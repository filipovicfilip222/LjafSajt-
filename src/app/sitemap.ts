import { ADRESA } from '@/data/sajt'
import { MetadataRoute } from 'next'
 
export default function sitemap(): MetadataRoute.Sitemap {
  
  
  return [
    {
      url: ADRESA,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}

