/** Shared form schema contains no private values. Never accept arbitrary table/column names. */
export type Field = { key: string; label: string; labelBn?: string; type?: 'number'|'date'|'textarea'|'checkbox'|'select'; options?: readonly string[]; required?: boolean; private?: boolean };
export const ROLES = ['Guest','Buyer','Individual Seller','Showroom Owner','Showroom Staff','Moderator','Administrator','Super Administrator'] as const;
export const CONTENT = {
 vehicles: { title:'Vehicles', titleBn:'গাড়ি', search:'slug', fields:[
  {key:'slug',label:'URL slug',labelBn:'URL স্লাগ',required:true},{key:'make',label:'Make',labelBn:'ব্র্যান্ড',required:true},{key:'model',label:'Model',labelBn:'মডেল',required:true},
  {key:'year',label:'Manufacture year',labelBn:'উৎপাদন বছর',type:'number',required:true},{key:'reg_year',label:'Registration year',labelBn:'নিবন্ধন বছর',type:'number'},
  {key:'colour',label:'Colour',labelBn:'রং'},{key:'asking_price',label:'Asking price (BDT)',labelBn:'চাওয়া দাম (BDT)',type:'number'},
  {key:'mileage_km',label:'Mileage km — leave blank if unknown',labelBn:'মাইলেজ কিমি — অজানা হলে খালি রাখুন',type:'number'},{key:'engine_cc',label:'Engine CC',labelBn:'ইঞ্জিন CC',type:'number'},
  {key:'highlights',label:'Highlights — one verified fact per line',labelBn:'হাইলাইট — এক লাইনে একটি যাচাইকৃত তথ্য',type:'textarea'},{key:'fuel',label:'Fuel',labelBn:'জ্বালানি'},{key:'fuel_detail',label:'Fuel / CNG detail',labelBn:'জ্বালানি / CNG বিবরণ'},{key:'papers',label:'Paper status — verified facts only',labelBn:'কাগজপত্রের অবস্থা — শুধু যাচাইকৃত তথ্য',type:'textarea'},
  {key:'tax_token_expired',label:'Tax token expired',labelBn:'ট্যাক্স টোকেনের মেয়াদ শেষ',type:'checkbox'},{key:'tax_token_valid_to',label:'Tax token valid to',labelBn:'ট্যাক্স টোকেন মেয়াদ',type:'date'},
  {key:'fitness_valid_to',label:'Fitness valid to',labelBn:'ফিটনেস মেয়াদ',type:'date'},{key:'cng_valid_to',label:'CNG valid to',labelBn:'CNG মেয়াদ',type:'date'},
  {key:'condition',label:'Condition',labelBn:'অবস্থা',type:'select',options:['Used','Reconditioned','Brand New']},
  {key:'transmission',label:'Transmission',labelBn:'ট্রান্সমিশন'},{key:'body_type',label:'Body type',labelBn:'বডি টাইপ'},{key:'location',label:'Area / sector only',labelBn:'শুধু এলাকা / সেক্টর'},
  {key:'listed_date',label:'Listed date',labelBn:'তালিকাভুক্তের তারিখ',type:'date'},{key:'showroom_id',label:'Showroom UUID — blank for house stock',labelBn:'শোরুম UUID — হাউস স্টকের জন্য খালি'},
  {key:'status',label:'Publication',labelBn:'প্রকাশনা',type:'select',options:['draft','pending','published','rejected','reserved','sold','archived']},
 ]},
 showrooms: {title:'Showrooms',titleBn:'শোরুম',search:'name',fields:[
  {key:'slug',label:'URL slug',labelBn:'URL স্লাগ',required:true},{key:'name',label:'Name',labelBn:'নাম',required:true},{key:'sector',label:'Area / sector',labelBn:'এলাকা / সেক্টর',required:true},
  {key:'type',label:'Business type',labelBn:'ব্যবসার ধরন'},{key:'hours',label:'Hours',labelBn:'খোলার সময়'},
  {key:'address',label:'Private street address — never published',labelBn:'ব্যক্তিগত ঠিকানা — কখনো প্রকাশ হবে না',private:true},{key:'phone',label:'Private showroom phone — never published',labelBn:'ব্যক্তিগত শোরুম ফোন — কখনো প্রকাশ হবে না',private:true},
  {key:'status',label:'Listing status',labelBn:'তালিকার অবস্থা',type:'select',options:['pending','listed','suspended']},
 ]},
 parts:{title:'Parts',titleBn:'পার্টস',search:'en',fields:[
  {key:'id',label:'Stable part ID (new records only)',labelBn:'স্থিতিশীল পার্ট ID (শুধু নতুন রেকর্ড)',required:true},{key:'category',label:'Category',labelBn:'ক্যাটাগরি',type:'select',options:['engine','gearbox','suspension','steering','brakes','electrical','ac','body','lights','hybrid','filters']},
  {key:'en',label:'English name',labelBn:'ইংরেজি নাম',required:true},{key:'bn',label:'বাংলা নাম',labelBn:'বাংলা নাম',required:true},
  {key:'fits',label:'Compatible models (comma separated: Axio, Premio, Allion, Corolla, Noah, Hiace)',labelBn:'সমন্বিত মডেল (কমা দিয়ে আলাদা: Axio, Premio, Allion, Corolla, Noah, Hiace)',required:true},
  {key:'active',label:'Visible in catalogue',labelBn:'ক্যাটালগে দৃশ্যমান',type:'checkbox'},
 ]},
 homepage:{title:'Homepage',titleBn:'হোমপেজ',search:'slot',fields:[
  {key:'slot',label:'Content slot',labelBn:'কনটেন্ট স্লট',type:'select',options:['hero','announcement']},
  {key:'title',label:'English heading',labelBn:'ইংরেজি শিরোনাম',required:true},{key:'body',label:'English text',labelBn:'ইংরেজি লেখা',type:'textarea',required:true},
  {key:'title_bn',label:'বাংলা শিরোনাম',labelBn:'বাংলা শিরোনাম',required:true},{key:'body_bn',label:'বাংলা লেখা',labelBn:'বাংলা লেখা',type:'textarea',required:true},
  {key:'active',label:'Visible on homepage',type:'checkbox'},
 ]},
} satisfies Record<string,{title:string;titleBn?:string;search:string;fields:Field[]}>;
export type Entity = keyof typeof CONTENT;
export function isEntity(value:string): value is Entity { return Object.hasOwn(CONTENT,value); }
