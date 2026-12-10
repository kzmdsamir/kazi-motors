import { OperationsSection } from '@/components/admin/OperationsSection';
import type { AdminSearch } from '@/components/admin/ContentSection';
export default async function Page({searchParams}:{searchParams:Promise<AdminSearch>}){return <OperationsSection section="sync" search={await searchParams}/>;}
