'use client';
import { useLanguage } from '@/context/AppContext';
export function HomeAnnouncement({title,body,title_bn,body_bn}:{title:string;body:string;title_bn:string;body_bn:string}){const {lang}=useLanguage();return <section className="mx-auto my-6 max-w-5xl rounded-lg border border-subtle bg-surface p-5"><h2 className="text-xl font-bold">{lang==='bn'?title_bn:title}</h2><p className="mt-2 whitespace-pre-wrap text-secondary">{lang==='bn'?body_bn:body}</p></section>;}
