/** Shared form schema contains no private values. Never accept arbitrary table/column names. */
export type Field = { key: string; label: string; type?: 'number'|'date'|'textarea'|'checkbox'|'select'; options?: readonly string[]; required?: boolean; private?: boolean };
export const ROLES = ['Guest','Buyer','Individual Seller','Showroom Owner','Showroom Staff','Moderator','Administrator','Super Administrator'] as const;
export const CONTENT = {
 vehicles: { title:'Vehicles', search:'slug', fields:[
  {key:'slug',label:'URL slug',required:true},{key:'make',label:'Make',required:true},{key:'model',label:'Model',required:true},
  {key:'year',label:'Manufacture year',type:'number',required:true},{key:'reg_year',label:'Registration year',type:'number'},
  {key:'colour',label:'Colour'},{key:'asking_price',label:'Asking price (BDT)',type:'number'},
  {key:'mileage_km',label:'Mileage km — leave blank if unknown',type:'number'},{key:'engine_cc',label:'Engine CC',type:'number'},
  {key:'highlights',label:'Highlights — one verified fact per line',type:'textarea'},{key:'fuel',label:'Fuel'},{key:'fuel_detail',label:'Fuel / CNG detail'},{key:'papers',label:'Paper status — verified facts only',type:'textarea'},
  {key:'tax_token_expired',label:'Tax token expired',type:'checkbox'},{key:'tax_token_valid_to',label:'Tax token valid to',type:'date'},
  {key:'fitness_valid_to',label:'Fitness valid to',type:'date'},{key:'cng_valid_to',label:'CNG valid to',type:'date'},
  {key:'condition',label:'Condition',type:'select',options:['Used','Reconditioned','Brand New']},
  {key:'transmission',label:'Transmission'},{key:'body_type',label:'Body type'},{key:'location',label:'Area / sector only'},
  {key:'listed_date',label:'Listed date',type:'date'},{key:'showroom_id',label:'Showroom UUID — blank for house stock'},
  {key:'status',label:'Publication',type:'select',options:['draft','pending','published','rejected','reserved','sold','archived']},
 ]},
 showrooms: {title:'Showrooms',search:'name',fields:[
  {key:'slug',label:'URL slug',required:true},{key:'name',label:'Name',required:true},{key:'sector',label:'Area / sector',required:true},
  {key:'type',label:'Business type'},{key:'hours',label:'Hours'},
  {key:'address',label:'Private street address — never published',private:true},{key:'phone',label:'Private showroom phone — never published',private:true},
  {key:'status',label:'Listing status',type:'select',options:['pending','listed','suspended']},
 ]},
 parts:{title:'Parts',search:'en',fields:[
  {key:'id',label:'Stable part ID (new records only)',required:true},{key:'category',label:'Category',type:'select',options:['engine','gearbox','suspension','steering','brakes','electrical','ac','body','lights','hybrid','filters']},
  {key:'en',label:'English name',required:true},{key:'bn',label:'বাংলা নাম',required:true},
  {key:'fits',label:'Compatible models (comma separated: Axio, Premio, Allion, Corolla, Noah, Hiace)',required:true},
  {key:'active',label:'Visible in catalogue',type:'checkbox'},
 ]},
 homepage:{title:'Homepage',search:'slot',fields:[
  {key:'slot',label:'Content slot',type:'select',options:['hero','announcement']},
  {key:'title',label:'English heading',required:true},{key:'body',label:'English text',type:'textarea',required:true},
  {key:'title_bn',label:'বাংলা শিরোনাম',required:true},{key:'body_bn',label:'বাংলা লেখা',type:'textarea',required:true},
  {key:'active',label:'Visible on homepage',type:'checkbox'},
 ]},
} satisfies Record<string,{title:string;search:string;fields:Field[]}>;
export type Entity = keyof typeof CONTENT;
export function isEntity(value:string): value is Entity { return Object.hasOwn(CONTENT,value); }
