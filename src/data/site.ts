import type { Localized } from './types';

export const site = {
  name: 'Crazy Moon',
  legal: 'Cervecería Crazy Moon',
  founded: 2017,
  tagline: {
    es: 'La vida sabe mejor bajo la luna.',
    en: 'Life tastes better under the moon.',
  } satisfies Localized,
  phone: '+52 222 261 9290',
  phoneHref: 'tel:+522222619290',
  whatsapp: '522222619290',
  email: 'info@crazymoon.mx',
  address: {
    street: 'Av. Miguel Hidalgo 106 A',
    neighborhood: 'Centro',
    postal: '72760',
    city: 'Cholula',
    state: 'Puebla',
    country: 'MX',
  },
  addressLine: 'Av. Miguel Hidalgo 106 A, Centro, 72760 Cholula, Puebla',
  maps: 'https://www.google.com/maps/search/?api=1&query=Av.+Miguel+Hidalgo+106+A%2C+Centro%2C+72760+Cholula%2C+Puebla',
  store: 'https://www.crazymoon.com.mx/store/',
  hours: [
    { day: { es: 'Lunes', en: 'Monday' }, value: { es: 'Cerrado', en: 'Closed' } },
    { day: { es: 'Martes', en: 'Tuesday' }, value: { es: '14:00–22:00', en: '2 pm–10 pm' } },
    { day: { es: 'Miércoles', en: 'Wednesday' }, value: { es: '14:00–22:00', en: '2 pm–10 pm' } },
    { day: { es: 'Jueves', en: 'Thursday' }, value: { es: '14:00–22:00', en: '2 pm–10 pm' } },
    { day: { es: 'Viernes', en: 'Friday' }, value: { es: '15:00–23:00', en: '3 pm–11 pm' } },
    { day: { es: 'Sábado', en: 'Saturday' }, value: { es: '15:00–23:00', en: '3 pm–11 pm' } },
    { day: { es: 'Domingo', en: 'Sunday' }, value: { es: '13:00–21:00', en: '1 pm–9 pm' } },
  ],
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/cerveceriacrazymoon' },
    { label: 'Instagram', href: 'https://www.instagram.com/cerveceriacrazymoon/' },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/company/cervecer%C3%ADa-crazy-moon/',
    },
  ],
  legalLinks: [
    {
      label: { es: 'Aviso de privacidad', en: 'Privacy policy' },
      href: 'https://www.crazymoon.com.mx/poliacutetica-de-privacidad.html',
    },
    {
      label: { es: 'Términos y condiciones', en: 'Terms & conditions' },
      href: 'https://www.crazymoon.com.mx/teacuterminos-y-condiciones.html',
    },
  ],
} as const;

export const waLink = (message: string): string =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
