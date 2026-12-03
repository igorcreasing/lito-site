import { base44 } from '@/api/base44Client';

export async function propagateProfilePhoto(user, photoUrl) {
  const [posts, comments, friendships, requests] = await Promise.all([
    base44.entities.Post.filter({ created_by_id: user.id }),
    base44.entities.Comment.filter({ created_by_id: user.id }),
    base44.entities.Friendship.filter({}),
    base44.entities.FriendshipRequest.filter({}),
  ]);

  const updates = [
    posts.length && base44.entities.Post.bulkUpdate(posts.map((item) => ({ id: item.id, author_photo_url: photoUrl }))),
    comments.length && base44.entities.Comment.bulkUpdate(comments.map((item) => ({ id: item.id, author_photo_url: photoUrl }))),
    friendships.length && base44.entities.Friendship.bulkUpdate(friendships.map((item) => ({
      id: item.id,
      ...(item.user_a_id === user.id ? { user_a_photo_url: photoUrl } : {}),
      ...(item.user_b_id === user.id ? { user_b_photo_url: photoUrl } : {}),
    }))),
    requests.length && base44.entities.FriendshipRequest.bulkUpdate(requests.map((item) => ({
      id: item.id,
      ...(item.from_user_id === user.id ? { from_photo_url: photoUrl } : {}),
      ...(item.to_user_id === user.id ? { to_photo_url: photoUrl } : {}),
    }))),
  ].filter(Boolean);
  await Promise.all(updates);
  window.dispatchEvent(new CustomEvent('lito-profile-updated', { detail: { photoUrl } }));
}