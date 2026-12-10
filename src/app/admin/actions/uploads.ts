'use server';
import { uploadImage } from '../../../lib/server/storage';
import { revalidatePath } from 'next/cache';
export async function uploadAdminImage(form: FormData) {
  const result = await uploadImage(form);
  revalidatePath('/cars', 'layout');
  revalidatePath('/showrooms', 'layout');
  return result;
}
