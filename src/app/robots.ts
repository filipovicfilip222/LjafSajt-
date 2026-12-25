import { ADRESA } from '@/data/sajt'
import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${ADRESA}/sitemap.xml`,
  }
}


