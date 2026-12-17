import campaignRaw from '../data/campaign.json';

export const campaign = campaignRaw;

export const spotFile = (id: string, lang: 'es' | 'en', format: string): string =>
  `/media/spots/${id}-${lang}-${format}.mp4`;

export const posterFile = (id: string, lang: 'es' | 'en', format: string): string =>
  `/media/posters/${id}-${lang}-${format}.jpg`;

export const campaignAsset = { spotFile, posterFile };
