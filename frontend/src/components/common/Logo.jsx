import { Link } from 'react-router-dom';

export default function Logo({ to = '/', compact = false, light = false }) {
  return (
    <Link to={to} className={`rm-logo ${light ? 'rm-logo--light' : ''}`} aria-label="RoadMitra home">
      <img src="/favicon.svg" alt="" width={36} height={36} />
      {!compact && (
        <span>
          Road<b>Mitra</b>
        </span>
      )}
    </Link>
  );
}
