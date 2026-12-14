import { CURRENCIES } from '@/config/platform';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AmenityKey,
  CurrencyCode,
  ExperienceTag,
  Locale,
  Property,
  PropertyCategory,
  Reservation, BlockedDate, Review, MessageThread,
} from '@/data/types';
import type { Database, Json } from '@/types/database';
import type {
  CreateReservationInput,
  MarketplaceRepository,
  ModerateListingInput,
  RepositoryResult,
  TransitionReservationInput,
} from './types';

const CATALOG_PAGE_SIZE = 40;
const RELATED_PAGE_SIZE = 200;

type PageError = { code: string; message: string };
type PageResponse<T> = { data: T[] | null; error: PageError | null };

/** Fetch all ordered pages; propagate any error rather than treating a partial result as complete. */
export async function readOrderedPages<T>(read: (from: number, to: number) => PromiseLike<PageResponse<T>>, size = RELATED_PAGE_SIZE): Promise<PageResponse<T>> {
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const page = await read(from, from + size - 1);
    if (page.error) return { data: null, error: page.error };
    if (!page.data) return { data: null, error: { code: 'PAGE_DATA_MISSING', message: 'Database page missing.' } };
    rows.push(...page.data);
    if (page.data.length < size) return { data: rows, error: null };
  }
}

function mapDbCategory(slug: string): PropertyCategory {
  const valid: PropertyCategory[] = [
    'villa',
    'apartment',
    'chalet',
    'guesthouse',
    'boutique_hotel',
    'cabin',
    'beachfront',
    'unique_stay',
  ];
  return valid.includes(slug as PropertyCategory) ? (slug as PropertyCategory) : 'villa';
}

/**
 * Connected-mode repository backed strictly by Supabase PostgreSQL + RLS + RPCs.
 * Never silently falls back to demonstration data on database or authorization errors.
 */
export class SupabaseMarketplaceRepository implements MarketplaceRepository {
  readonly mode = 'connected' as const;

  constructor(private readonly client: SupabaseClient<Database>) {}

  async listPublishedProperties(includeOwned = false): Promise<RepositoryResult<Property[]>> {
    const precision=await this.client.from('currencies').select('minor_digits').eq('code','TND').single();
    if(precision.error || precision.data?.minor_digits!==CURRENCIES.TND.minorDigits)return {ok:false,code:'CURRENCY_SCHEMA_MISMATCH',error:'The TND currency upgrade is not active. Catalog temporarily unavailable.'};
    const properties: Property[] = [];
    for (let offset = 0; ; offset += CATALOG_PAGE_SIZE) {
      const page = await this.listPropertyPage(includeOwned, offset);
      if (!page.ok) return page;
      properties.push(...page.data);
      if (page.data.length < CATALOG_PAGE_SIZE) return { ok: true, data: properties };
    }
  }

  async discoverPage(scope:{city?:string;category?:PropertyCategory;guests?:number;after?:string}):Promise<RepositoryResult<Property[]>>{
    const precision=await this.client.from('currencies').select('minor_digits').eq('code','TND').single();
    if(precision.error || precision.data?.minor_digits!==CURRENCIES.TND.minorDigits)return {ok:false,code:'CURRENCY_SCHEMA_MISMATCH',error:'Currency schema mismatch'};
    return this.listPropertyPage(false,0,scope);
  }

  private async listPropertyPage(includeOwned: boolean, offset: number, scope?:{city?:string;category?:PropertyCategory;guests?:number;after?:string}): Promise<RepositoryResult<Property[]>> {
    let query = this.client
      .from('properties')
      .select(
        `
        id, host_id, slug, title, category_slug, city_name, region_name, country_name,
        timezone, lat, lng, map_location_known, bedrooms, beds, bathrooms, max_guests, min_stay_nights,
        cancellation_policy, instant_book, wifi_mbps, workspace_details, description,
        highlights, accessibility_features, selected, status, rejection_reason,
        rating_avg, review_count, is_demo, created_at
      `
      )
      .eq('is_demo',false).eq('country_name','Tunisia').eq('timezone','Africa/Tunis');
    if(!includeOwned) query=query.eq('status','published');
    if(scope?.city)query=query.eq('city_name',scope.city);
    if(scope?.category)query=query.eq('category_slug',scope.category);
    if(scope?.guests)query=query.gte('max_guests',scope.guests);
    if(scope?.after)query=query.gt('id',scope.after);
    const {data,error}=await (scope?query.order('id').limit(CATALOG_PAGE_SIZE):query.order('created_at',{ascending:false}).order('id').range(offset, offset + CATALOG_PAGE_SIZE - 1));

    if (error) {
      return { ok: false, code: error.code ?? 'DB_QUERY_FAILED', error: error.message };
    }

    const propIds = (data ?? []).map((p) => p.id);
    if (propIds.length === 0) {
      return { ok: true, data: [] };
    }

    const today = new Date().toISOString().slice(0,10);
    const [pricingRes, imagesRes, amenityRes, experienceRes, ruleRes, rateRes, offerRes] = await Promise.all([
      readOrderedPages((from,to)=>this.client.from('property_pricing').select('*').in('property_id',propIds).order('property_id').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_images').select('property_id,bucket_id,public_url,storage_path,sort_order').in('property_id',propIds).order('property_id').order('sort_order').order('id').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_amenities').select('*').in('property_id',propIds).order('property_id').order('amenity_slug').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_experiences').select('*').in('property_id',propIds).order('property_id').order('experience_slug').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_rules').select('*').in('property_id',propIds).order('id').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_availability').select('*').in('property_id',propIds).not('override_nightly_minor','is',null).gte('stay_date',today).order('property_id').order('stay_date').order('id').range(from,to)),
      readOrderedPages((from,to)=>this.client.from('property_offers').select('*').in('property_id',propIds).eq('is_active',true).gte('valid_until',today).order('id').range(from,to)),
    ]);

    if (pricingRes.error) {
      return { ok: false, code: pricingRes.error.code ?? 'PRICING_QUERY_FAILED', error: pricingRes.error.message };
    }

    if (imagesRes.error) {
      return { ok: false, code: imagesRes.error.code ?? 'IMAGES_QUERY_FAILED', error: imagesRes.error.message };
    }

    const relatedError=amenityRes.error ?? experienceRes.error ?? ruleRes.error ?? rateRes.error ?? offerRes.error;
    if(relatedError)return {ok:false,code:relatedError.code,error:relatedError.message};
    const pricingMap = new Map((pricingRes.data ?? []).map((pr) => [pr.property_id, pr]));
    const imageMap = new Map<string, string[]>();
    const imageRows=(imagesRes.data ?? []).filter(i=>i.bucket_id==='property-photos-private');
    for(const img of imageRows){
      const url = '/api/media/property?path=' + encodeURIComponent(img.storage_path);
      const list=imageMap.get(img.property_id) ?? [];
      list.push(url);imageMap.set(img.property_id,list);
    }

    if ((data ?? []).some(row => !pricingMap.has(row.id) || !Number.isSafeInteger(pricingMap.get(row.id)?.base_nightly_minor) || (pricingMap.get(row.id)?.base_nightly_minor ?? 0) <= 0)) {
      return { ok: false, code: 'LISTING_PRICING_INCOMPLETE', error: 'Published listing pricing is incomplete.' };
    }

    const mapped: Property[] = (data ?? []).map((row) => {
      const pricing = pricingMap.get(row.id);
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        category: mapDbCategory(row.category_slug),
        city: row.city_name,
        region: row.region_name,
        country: row.country_name,
        timezone: row.timezone,
        lat: Number(row.lat),
        lng: Number(row.lng),
        mapLocationKnown: row.map_location_known,
        baseNightlyMinor: pricing?.base_nightly_minor ?? 0,
        cleaningFeeMinor: pricing?.cleaning_fee_minor ?? 0,
        currencyCode: (pricing?.currency_code ?? 'USD') as CurrencyCode,
        bedrooms: row.bedrooms,
        beds: row.beds,
        bathrooms: row.bathrooms,
        maxGuests: row.max_guests,
        minStayNights: row.min_stay_nights,
        rating: Number(row.rating_avg ?? 0),
        reviewCount: row.review_count ?? 0,
        images: imageMap.get(row.id) ?? [],
        photoPaths:imageRows.filter(i=>i.property_id===row.id).map(i=>i.storage_path),
        description: row.description,
        highlights: row.highlights ?? [],
        amenities: (amenityRes.data ?? []).filter(a=>a.property_id===row.id).map(a=>a.amenity_slug as AmenityKey),
        experienceTags: (experienceRes.data ?? []).filter(a=>a.property_id===row.id).map(a=>a.experience_slug as ExperienceTag),
        instantBook: row.instant_book,
        accessibilityFeatures: row.accessibility_features ?? [],
        houseRules: (ruleRes.data ?? []).filter(a=>a.property_id===row.id).map(a=>a.rule_text),
        seasonalRates:(rateRes.data ?? []).filter(a=>a.property_id===row.id && a.override_nightly_minor!==null).map(a=>({id:a.id,label:'Seasonal price',startDate:a.stay_date,endDate:a.stay_date,nightlyMinor:a.override_nightly_minor!})),
        specialOffer:(()=>{const a=(offerRes.data ?? []).filter(a=>a.property_id===row.id).sort((a,b)=>b.discount_percent-a.discount_percent)[0];return a?{discountPercent:a.discount_percent,label:a.label,validUntil:a.valid_until}:undefined;})(),
        cancellationPolicy: row.cancellation_policy,
        wifiMbps: row.wifi_mbps ?? undefined,
        workspaceDetails: row.workspace_details ?? undefined,
        hostId: row.host_id,
        selected: row.selected,
        status: row.status,
        rejectionReason: row.rejection_reason ?? undefined,
        createdAt: row.created_at,
        isDemo: row.is_demo,
      };
    });

    return { ok: true, data: mapped };
  }

  async listUserReservations(userId: string, allVisible=false): Promise<RepositoryResult<Reservation[]>> {
    let query = this.client
      .from('reservations')
      .select(
        'id, property_id, guest_user_id, host_id, check_in, check_out, adults, children, infants, currency_code, total_minor, status, message_to_host, created_at'
      )
      ;
    if(!allVisible)query=query.eq('guest_user_id',userId);
    const {data,error}=await query.order('created_at',{ascending:false});

    if (error) {
      return { ok: false, code: error.code ?? 'RESERVATION_QUERY_FAILED', error: error.message };
    }

    const resIds = (data ?? []).map((r) => r.id);
    const propIds = Array.from(new Set((data ?? []).map((r) => r.property_id)));

    const [breakdownsRes, propsRes] = await Promise.all([
      resIds.length > 0
        ? this.client.from('reservation_price_breakdowns').select('*').in('reservation_id', resIds)
        : Promise.resolve({ data: [], error: null }),
      propIds.length > 0
        ? this.client.from('properties').select('id, slug, title').in('id', propIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (breakdownsRes.error || propsRes.error) {
      const failure = breakdownsRes.error ?? propsRes.error;
      return { ok: false, code: failure?.code ?? 'RESERVATION_DETAILS_FAILED', error: failure?.message ?? 'Unable to load reservation details.' };
    }
    const guests = allVisible && resIds.length ? await this.client.from('reservation_guests').select('reservation_id,guest_name,guest_email').in('reservation_id',resIds).eq('guest_type','primary_adult') : {data:[],error:null};
    if(guests.error)return {ok:false,code:guests.error.code,error:guests.error.message};
    const bdMap = new Map((breakdownsRes.data ?? []).map((b) => [b.reservation_id, b]));
    const propMap = new Map((propsRes.data ?? []).map((p) => [p.id, p]));

    if ((data ?? []).some(row => !bdMap.has(row.id))) {
      return { ok: false, code: 'RESERVATION_PRICE_INCOMPLETE', error: 'Reservation price details are incomplete.' };
    }
    const mapped: Reservation[] = (data ?? []).map((row) => {
      const bd = bdMap.get(row.id);
      const prop = propMap.get(row.property_id);
      return {
        id: row.id,
        propertyId: row.property_id,
        propertySlug: prop?.slug ?? row.property_id,
        propertyTitle: prop?.title ?? 'Property',
        guestId: row.guest_user_id,
        guestName: guests.data?.find(g=>g.reservation_id===row.id)?.guest_name ?? '',
        guestEmail: guests.data?.find(g=>g.reservation_id===row.id)?.guest_email ?? '',
        hostId: row.host_id,
        checkIn: row.check_in,
        checkOut: row.check_out,
        adults: row.adults,
        children: row.children,
        infants: row.infants,
        nightlyRateMinor: bd?.nightly_rate_minor ?? 0,
        nights: bd?.nights ?? 1,
        discountMinor: bd?.discount_minor ?? 0,
        cleaningFeeMinor: bd?.cleaning_fee_minor ?? 0,
        taxesMinor: bd?.taxes_minor ?? 0,
        serviceFeeMinor: bd?.service_fee_minor ?? 0,
        totalMinor: row.total_minor,
        currencyCode: row.currency_code as CurrencyCode,
        status: row.status,
        messageToHost: row.message_to_host ?? undefined,
        createdAt: row.created_at,
        isDemoRequest: false,
      };
    });

    return { ok: true, data: mapped };
  }

  async readCalendar(properties:Property[]):Promise<RepositoryResult<BlockedDate[]>>{
    const rows: {property_id:string;stay_date:string}[] = [];
    // Scope REST reads to small sets of visible properties. The existing public RPC
    // still computes its 365-day horizon in PostgreSQL; booking RPC remains authoritative.
    for (let offset=0;offset<properties.length;offset+=CATALOG_PAGE_SIZE) {
      const ids=properties.slice(offset,offset+CATALOG_PAGE_SIZE).map(p=>p.id);
      const [calendar,own]=await Promise.all([
        readOrderedPages((from,to)=>this.client.rpc('public_calendar',{}).in('property_id',ids).order('property_id').order('stay_date').range(from,to)),
        readOrderedPages((from,to)=>this.client.from('property_availability').select('property_id,stay_date').in('property_id',ids).eq('is_available',false).order('property_id').order('stay_date').range(from,to)),
      ]);
      const err=calendar.error ?? own.error;if(err)return {ok:false,code:err.code,error:err.message};
      rows.push(...(calendar.data ?? []),...(own.data ?? []));
    }
    return {ok:true,data:Array.from(new Map(rows.map(r=>[r.property_id+':'+r.stay_date,{id:r.property_id+':'+r.stay_date,propertyId:r.property_id,date:r.stay_date,reason:'Unavailable'}])).values())};
  }

  async saveListing(property:Property,owner:string,initialBlocks:string[],existing?:Property):Promise<RepositoryResult<string>>{
    const precision=await this.client.from('currencies').select('minor_digits').eq('code',property.currencyCode).single();
    if(precision.error || precision.data?.minor_digits!==CURRENCIES[property.currencyCode].minorDigits)return {ok:false,code:'CURRENCY_SCHEMA_MISMATCH',error:'Currency precision is not ready.'};
    const uploaded:string[]=[];
    const photoPaths:string[]=[];
    try{
      for(const image of property.images){
        const existingPath=existing?.photoPaths?.[existing.images.indexOf(image)];
        if(existingPath){photoPaths.push(existingPath);continue;}
        if(!/^data:image\/(jpeg|png|webp);base64,/.test(image))throw Error('Upload your own JPEG, PNG or WebP photos.');
        const blob=await (await fetch(image)).blob();
        if(blob.size>5*1024*1024)throw Error('Photo exceeds 5 MB.');
        const ext=blob.type==='image/jpeg'?'jpg':blob.type==='image/png'?'png':'webp';
        const path=owner+'/'+property.id+'/'+crypto.randomUUID()+'.'+ext;
        const result=await this.client.storage.from('property-photos-private').upload(path,blob,{contentType:blob.type,upsert:false});
        if(result.error)throw result.error;
        uploaded.push(path);photoPaths.push(path);
      }
      const payload=JSON.parse(JSON.stringify({...property,currencyMinorDigits:CURRENCIES[property.currencyCode].minorDigits,images:undefined,photoPaths,initialBlocks})) as Json;
      const {data,error}=await this.client.rpc('save_listing',{p_payload:payload,p_submit:property.status!=='draft'});
      if(error || !data)throw error ?? Error('Listing transaction failed.');
      return {ok:true,data};
    }catch(e){
      // Orphan cleanup only; database policy prevents deleting linked photos.
      if(uploaded.length)await this.client.storage.from('property-photos-private').remove(uploaded);
      return {ok:false,code:'LISTING_SAVE_FAILED',error:e instanceof Error?e.message:'Unable to save listing.'};
    }
  }

  async listReviews():Promise<RepositoryResult<Review[]>>{
    const {data,error}=await this.client.rpc('read_reviews',{});
    if(error)return {ok:false,code:error.code,error:error.message};
    return {ok:true,data:(data ?? []).map(r=>({id:r.id,propertyId:r.property_id,reservationId:r.reservation_id ?? undefined,userId:r.author_user_id ?? undefined,authorName:r.author_name,authorLocation:r.author_location,rating:r.rating,date:r.created_at.slice(0,10),comment:r.comment}))};
  }

  async listThreads(properties:Property[],hosts:{id:string;name:string}[],owner:string,ownerName:string):Promise<RepositoryResult<MessageThread[]>>{
    const {data:members,error:memberError}=await this.client.from('conversation_participants').select('conversation_id').eq('user_id',owner);
    if(memberError)return {ok:false,code:memberError.code,error:memberError.message};
    const ids=(members ?? []).map(m=>m.conversation_id);
    if(!ids.length)return {ok:true,data:[]};
    const [threads,participants,messages]=await Promise.all([
      this.client.from('conversations').select('*').in('id',ids),
      this.client.from('conversation_participants').select('*').in('conversation_id',ids),
      this.client.from('messages').select('*').in('conversation_id',ids).order('created_at',{ascending:true}).limit(1000),
    ]);
    const err=threads.error ?? participants.error ?? messages.error;
    if(err)return {ok:false,code:err.code,error:err.message};
    return {ok:true,data:(threads.data ?? []).flatMap(t=>{
      const prop=properties.find(p=>p.id===t.property_id);
      const guest=participants.data?.find(p=>p.conversation_id===t.id && p.role_in_thread==='guest');
      const host=participants.data?.find(p=>p.conversation_id===t.id && p.role_in_thread==='host');
      if(!guest || !host || !prop)return [];
      const hostName=hosts.find(h=>h.id===prop.hostId)?.name ?? 'Host';
      const guestName=guest.user_id===owner?ownerName:'Traveler';
      const threadMessages=(messages.data ?? []).filter(m=>m.conversation_id===t.id).map(m=>({id:m.id,sender:m.sender_user_id===host.user_id?'host' as const:'guest' as const,senderName:m.sender_user_id===host.user_id?hostName:guestName,text:m.body,sentAt:m.created_at}));
      return [{id:t.id,propertyId:t.property_id,propertyTitle:prop.title,hostId:prop.hostId,hostName,guestId:guest.user_id,guestName,updatedAt:threadMessages.at(-1)?.sentAt ?? t.updated_at,messages:threadMessages}];
    })};
  }

  async createReservationRequest(
    input: CreateReservationInput
  ): Promise<RepositoryResult<Reservation>> {
    const { data, error } = await this.client.rpc('create_reservation_request', {
      p_property_id: input.propertyId,
      p_check_in: input.checkIn,
      p_check_out: input.checkOut,
      p_adults: input.adults,
      p_children: input.children,
      p_infants: input.infants,
      p_guest_name: input.guestName,
      p_guest_email: input.guestEmail,
      p_message: input.messageToHost ?? null,
      p_idempotency_key: input.idempotencyKey ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'RESERVATION_RPC_FAILED',
        error: error?.message ?? 'Reservation request failed.',
      };
    }

    const { data: bd, error: breakdownError } = await this.client
      .from('reservation_price_breakdowns')
      .select('*')
      .eq('reservation_id', data.id)
      .maybeSingle();

    if (breakdownError || !bd) return {ok:false,code:breakdownError?.code ?? 'RESERVATION_PRICE_INCOMPLETE',error:breakdownError?.message ?? 'Reservation price details are unavailable; refresh your trips before retrying.'};
    return {
      ok: true,
      data: {
        id: data.id,
        propertyId: data.property_id,
        propertySlug: data.property_id,
        propertyTitle: 'Property',
        guestId: data.guest_user_id,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        hostId: data.host_id,
        checkIn: data.check_in,
        checkOut: data.check_out,
        adults: data.adults,
        children: data.children,
        infants: data.infants,
        nightlyRateMinor: bd?.nightly_rate_minor ?? 0,
        nights: bd?.nights ?? 1,
        discountMinor: bd?.discount_minor ?? 0,
        cleaningFeeMinor: bd?.cleaning_fee_minor ?? 0,
        taxesMinor: bd?.taxes_minor ?? 0,
        serviceFeeMinor: bd?.service_fee_minor ?? 0,
        totalMinor: data.total_minor,
        currencyCode: data.currency_code as CurrencyCode,
        status: data.status,
        messageToHost: data.message_to_host ?? undefined,
        createdAt: data.created_at,
        isDemoRequest: false,
      },
    };
  }

  async transitionReservationStatus(
    input: TransitionReservationInput
  ): Promise<RepositoryResult<{ id: string; status: Reservation['status'] }>> {
    const { data, error } = await this.client.rpc('transition_reservation_status', {
      p_reservation_id: input.reservationId,
      p_next_status: input.nextStatus,
      p_note: input.note ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'TRANSITION_FAILED',
        error: error?.message ?? 'Unable to transition reservation status.',
      };
    }

    return { ok: true, data: { id: data.id, status: data.status } };
  }

  async toggleFavorite(
    userId: string,
    propertyId: string
  ): Promise<RepositoryResult<{ saved: boolean }>> {
    const { data: existing, error: lookupError } = await this.client
      .from('favorites')
      .select('property_id')
      .eq('user_id', userId)
      .eq('property_id', propertyId)
      .maybeSingle();

    if (lookupError) {
      return { ok: false, code: lookupError.code ?? 'FAVORITE_LOOKUP_FAILED', error: lookupError.message };
    }

    if (existing) {
      const { error } = await this.client
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('property_id', propertyId);
      if (error) return { ok: false, code: error.code ?? 'FAVORITE_DELETE_FAILED', error: error.message };
      return { ok: true, data: { saved: false } };
    }

    const { error } = await this.client
      .from('favorites')
      .insert({ user_id: userId, property_id: propertyId });
    if (error) return { ok: false, code: error.code ?? 'FAVORITE_INSERT_FAILED', error: error.message };
    return { ok: true, data: { saved: true } };
  }

  async saveUserPreferences(
    userId: string,
    prefs: { locale: Locale; currency: CurrencyCode }
  ): Promise<RepositoryResult<{ locale: Locale; currency: CurrencyCode }>> {
    const { error } = await this.client.from('user_preferences').upsert({
      user_id: userId,
      preferred_locale: prefs.locale,
      preferred_currency: prefs.currency,
    });
    if (error) {
      return { ok: false, code: error.code ?? 'PREFS_SAVE_FAILED', error: error.message };
    }
    return { ok: true, data: prefs };
  }

  async moderateListing(
    input: ModerateListingInput
  ): Promise<RepositoryResult<{ id: string; status: ModerateListingInput['nextStatus'] }>> {
    const { data, error } = await this.client.rpc('admin_moderate_listing', {
      p_property_id: input.propertyId,
      p_next_status: input.nextStatus,
      p_reason: input.reason ?? null,
      p_selected: input.selected ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'ADMIN_MODERATE_FAILED',
        error: error?.message ?? 'Moderation update failed.',
      };
    }

    return { ok: true, data: { id: data.id, status: data.status } };
  }
}
