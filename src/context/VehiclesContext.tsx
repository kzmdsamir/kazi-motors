'use client';
import { createContext,useContext } from 'react';
import type { Vehicle } from '@/lib/types';
export const VehiclesContext=createContext<Vehicle[]>([]);
export function useVehicles(){return useContext(VehiclesContext);}
