'use client';
import { createContext,useContext } from 'react';
import { PARTS,type Part } from '@/data/products';
export const PartsContext=createContext<Part[]>(PARTS);
export function useParts(){return useContext(PartsContext);}
