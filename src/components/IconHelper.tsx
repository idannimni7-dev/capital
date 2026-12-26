import {
  Coffee,
  Shirt,
  Train,
  Briefcase,
  Utensils,
  Car,
  ShoppingBag,
  Sparkles,
  Wallet,
  Receipt,
  CreditCard
} from 'lucide-react';
import type { CategoryType } from '../types';

export const getCategoryIcon = (iconName: string, category?: CategoryType) => {
  const props = { className: "w-5 h-5" };

  switch (iconName) {
    case 'coffee':
      return <Coffee {...props} />;
    case 'shirt':
      return <Shirt {...props} />;
    case 'train':
      return <Train {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'utensils':
      return <Utensils {...props} />;
    case 'car':
      return <Car {...props} />;
    case 'shopping-bag':
      return <ShoppingBag {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    default:
      if (category === 'אוכל וקפה') return <Coffee {...props} />;
      if (category === 'ביגוד') return <Shirt {...props} />;
      if (category === 'תחבורה') return <Car {...props} />;
      if (category === 'הכנסה') return <Briefcase {...props} />;
      if (category === 'חשבונות') return <Receipt {...props} />;
      return <CreditCard {...props} />;
  }
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    maximumFractionDigits: 0
  }).format(amount);
};

export const formatExactCurrency = (amount: number): string => {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};
