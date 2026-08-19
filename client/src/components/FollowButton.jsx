import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api';
import { toast } from 'sonner';
import { UserPlus, UserCheck } from 'lucide-react';

export default function FollowButton({ userId, initialFollowing = false, onToggle }) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  if (!user || user._id === userId) return null;

  const handle = async () => {
    setLoading(true);
    try {
      const res = await usersApi.follow(userId);
      setFollowing(res.data.following);
      onToggle?.(res.data.following);
      toast.success(res.data.following ? 'Following!' : 'Unfollowed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handle} disabled={loading}
      className={`btn text-sm ${following ? 'btn-outline' : 'btn-primary'}`}>
      {following ? <UserCheck size={15} /> : <UserPlus size={15} />}
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
