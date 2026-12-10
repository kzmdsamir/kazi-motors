import { ContentSection,type AdminSearch } from '@/components/admin/ContentSection';
export default async function Page({searchParams}:{searchParams:Promise<AdminSearch>}){return <ContentSection entity="showrooms" search={await searchParams}/>;}
