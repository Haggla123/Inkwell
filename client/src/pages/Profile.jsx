import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import FollowButton from '../components/FollowButton';
import { ProfileSkeleton, PostSkeleton } from '../components/Skeletons';
import { toast } from 'sonner';
import { Calendar, Users, FileText, Globe, Twitter } from 'lucide-react';
import { fmtDate, avatar } from '../lib/utils';

export default function Profile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    setLoading(true);
    usersApi.get(id)
      .then(res => {
        setProfile(res.data.user);
        setPosts(res.data.posts);
        setFollowing(res.data.user.isFollowing || false);
      })
      .catch(() => toast.error('Profile not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleFollowToggle = (isNowFollowing) => {
    setFollowing(isNowFollowing);
    setProfile(p => ({
      ...p,
      followerCount: p.followerCount + (isNowFollowing ? 1 : -1),
    }));
  };

  const isOwn = user?._id === id;

  if (loading) return (
    <div className="max-w-3xl mx-auto py-12 px-4 space-y-8">
      <ProfileSkeleton />
      <PostSkeleton />
      <PostSkeleton />
    </div>
  );

  if (!profile) return (
    <div className="text-center py-24">
      <h2 className="font-serif text-2xl font-bold mb-2">User not found</h2>
      <Link to="/" className="btn btn-primary mt-4 inline-flex">Go home</Link>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 animate-fade-in">
      {/* Profile header */}
      <div className="mb-10">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-full flex items-center justify-center font-bold text-2xl text-white shrink-0"
              style={{ background: 'var(--accent)' }}>
              {profile.photoURL
                ? <img src={profile.photoURL} alt="" className="w-20 h-20 rounded-full object-cover" />
                : avatar(profile.displayName)}
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--text)' }}>
                {profile.displayName}
              </h1>
              <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {profile.role === 'admin' ? '⚡ Admin' : profile.role === 'writer' ? '✍️ Writer' : '📖 Reader'}
                {profile.isVerified && ' · ✓ Verified'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwn ? (
              <Link to="/settings" className="btn btn-outline text-sm">Edit profile</Link>
            ) : (
              <FollowButton
                userId={profile._id}
                initialFollowing={following}
                onToggle={handleFollowToggle}
              />
            )}
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="mt-5 text-base leading-relaxed max-w-xl" style={{ color: 'var(--text)' }}>
            {profile.bio}
          </p>
        )}

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-5 mt-5 text-sm" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <Users size={14} />
            <strong style={{ color: 'var(--text)' }}>{profile.followerCount || 0}</strong> followers ·
            <strong style={{ color: 'var(--text)' }}>{profile.followingCount || 0}</strong> following
          </span>
          <span className="flex items-center gap-1.5">
            <FileText size={14} /> {posts.length} posts
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar size={14} /> Joined {fmtDate(profile.createdAt, 'MMM yyyy')}
          </span>
        </div>

        {/* Social links */}
        <div className="flex items-center gap-3 mt-3">
          {profile.socialLinks?.twitter && (
            <a href={`https://twitter.com/${profile.socialLinks.twitter}`}
              target="_blank" rel="noreferrer"
              className="flex items-center gap-1 text-sm hover:opacity-70 transition-opacity"
              style={{ color: 'var(--text-muted)' }}>
              <Twitter size={14} /> @{profile.socialLinks.twitter}
            </a>
          )}
          {profile.socialLinks?.website && (
            <a href={profile.socialLinks.website}
              target="_blank" rel="noreferrer"
              className="flex items-center gap-1 text-sm hover:opacity-70 transition-opacity"
              style={{ color: 'var(--text-muted)' }}>
              <Globe size={14} /> Website
            </a>
          )}
        </div>
      </div>

      <hr className="divider mb-8" />

      {/* Posts */}
      <section>
        <h2 className="font-serif text-xl font-bold mb-2">
          {isOwn ? 'Your published posts' : `Posts by ${profile.displayName.split(' ')[0]}`}
        </h2>
        {posts.length === 0 ? (
          <div className="text-center py-16">
            <p style={{ color: 'var(--text-muted)' }} className="text-sm">
              {isOwn ? 'You havent published anything yet.' : 'No published posts yet.'}
            </p>
            {isOwn && (
              <Link to="/new-post" className="btn btn-primary mt-4 inline-flex">Write your first post</Link>
            )}
          </div>
        ) : (
          <div>
            {posts.map(post => <PostCard key={post._id} post={post} />)}
          </div>
        )}
      </section>
    </div>
  );
}
