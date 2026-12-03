import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function useAdminRecords(entity, search, titleField, sort) {
  const [term, setTerm] = useState('');
  useEffect(() => { const timer = setTimeout(() => setTerm(search.trim()), 300); return () => clearTimeout(timer); }, [search]);
  return useInfiniteQuery({
    queryKey: ['admin-records', entity, term, sort], initialPageParam: undefined,
    queryFn: ({ pageParam }) => base44.entities[entity].filter(term ? { [titleField]: { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {}, { sort, limit: 50, cursor: pageParam }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
}