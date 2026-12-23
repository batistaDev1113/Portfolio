import { MetadataRoute } from 'next';
import projects from '../data/projects.json';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.yuniorbatista.com';
  const lastModified = new Date();
  const projectRoutes: MetadataRoute.Sitemap = projects.map((project) => ({
    url: `${baseUrl}/projects/${project.slug}`,
    lastModified,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${baseUrl}/resume`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...projectRoutes,
    {
      url: `${baseUrl}/llms.txt`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/index.md`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/openapi.json`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}
