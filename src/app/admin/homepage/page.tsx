import { ContentSection,type AdminSearch } from '@/components/admin/ContentSection';
export default async function Page({searchParams}:{searchParams:Promise<AdminSearch>}){return <ContentSection entity="homepage" search={await searchParams}/>;}
