import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export function useAdminSubjects() {
  return useInfiniteQuery({
    queryKey: ['admin-subjects'], initialPageParam: undefined,
    queryFn: ({ pageParam }) => base44.entities.Subject.filter({}, { sort: 'order', limit: 50, cursor: pageParam, fields: ['name'] }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
}

export default function useAdminTopics(search, subjectId) {
  const [term, setTerm] = useState(search);
  useEffect(() => { const timer = setTimeout(() => setTerm(search.trim()), 300); return () => clearTimeout(timer); }, [search]);
  const query = {};
  if (subjectId) query.subject_id = subjectId;
  if (term) query.title = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  return useInfiniteQuery({
    queryKey: ['admin-topics', term, subjectId], initialPageParam: undefined,
    queryFn: ({ pageParam }) => base44.entities.Topic.filter(query, { sort: 'order', limit: 50, cursor: pageParam, fields: ['title', 'subject_id', 'group', 'order', 'difficulty'] }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
}

export function useAdminTopic(id) {
  return useQuery({ queryKey: ['admin-topic', id], queryFn: () => base44.entities.Topic.get(id), retry: false });
}