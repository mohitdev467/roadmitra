import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import Logo from '@/components/common/Logo';
import Seo from '@/components/common/Seo';
import { ROLE_HOME } from '@/config/constants';

export default function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div className="rm-notfound">
      <Seo title="Page not found" noIndex />
      <Logo />
      <Result
        status="404"
        title="Wrong turn!"
        subTitle="The page you’re looking for doesn’t exist or has moved."
        extra={
          <Link to={user ? ROLE_HOME[user.role] : '/'}>
            <Button type="primary" size="large">
              {user ? 'Back to dashboard' : 'Back to home'}
            </Button>
          </Link>
        }
      />
    </div>
  );
}
