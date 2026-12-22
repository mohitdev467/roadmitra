import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/config/constants';

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://roadmitra.in';

export default function Seo({ title, description, path, noIndex, image }) {
  const fullTitle = title.includes(APP_NAME) ? title : `${title} | ${APP_NAME}`;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {description && <meta property="og:description" content={description} />}
      <meta property="og:title" content={fullTitle} />
      {image && <meta property="og:image" content={`${SITE_URL}${image}`} />}
      {path && <link rel="canonical" href={`${SITE_URL}${path}`} />}
      {path && <meta property="og:url" content={`${SITE_URL}${path}`} />}
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}
