import { supabase } from '@/lib/supabase'
import { Memo, MemoFormData } from '@/types/memo'

// 메모 인터페이스 타입을 데이터베이스 행 타입에 맞게 변환
interface DatabaseMemo {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  created_at: string
  updated_at: string
}

// 데이터베이스 메모를 앱 메모 타입으로 변환
const transformDbMemoToMemo = (dbMemo: DatabaseMemo): Memo => ({
  id: dbMemo.id,
  title: dbMemo.title,
  content: dbMemo.content,
  category: dbMemo.category,
  tags: dbMemo.tags,
  createdAt: dbMemo.created_at,
  updatedAt: dbMemo.updated_at,
})

// 앱 메모 타입을 데이터베이스 삽입용으로 변환
const transformMemoToDbInsert = (memo: MemoFormData) => ({
  title: memo.title,
  content: memo.content,
  category: memo.category,
  tags: memo.tags,
})

export const memoService = {
  // 모든 메모 가져오기
  async getMemos(): Promise<Memo[]> {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching memos:', error)
        throw error
      }

      return data ? data.map(transformDbMemoToMemo) : []
    } catch (error) {
      console.error('Failed to fetch memos:', error)
      throw error
    }
  },

  // 메모 생성
  async createMemo(formData: MemoFormData): Promise<Memo> {
    try {
      const insertData = transformMemoToDbInsert(formData)
      
      const { data, error } = await supabase
        .from('memos')
        .insert(insertData)
        .select()
        .single()

      if (error) {
        console.error('Error creating memo:', error)
        throw error
      }

      return transformDbMemoToMemo(data)
    } catch (error) {
      console.error('Failed to create memo:', error)
      throw error
    }
  },

  // 메모 업데이트
  async updateMemo(id: string, formData: MemoFormData): Promise<Memo> {
    try {
      const updateData = transformMemoToDbInsert(formData)
      
      const { data, error } = await supabase
        .from('memos')
        .update(updateData)
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error updating memo:', error)
        throw error
      }

      return transformDbMemoToMemo(data)
    } catch (error) {
      console.error('Failed to update memo:', error)
      throw error
    }
  },

  // 메모 삭제
  async deleteMemo(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('memos')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error deleting memo:', error)
        throw error
      }
    } catch (error) {
      console.error('Failed to delete memo:', error)
      throw error
    }
  },

  // 특정 메모 가져오기
  async getMemoById(id: string): Promise<Memo | null> {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          return null
        }
        console.error('Error fetching memo by id:', error)
        throw error
      }

      return data ? transformDbMemoToMemo(data) : null
    } catch (error) {
      console.error('Failed to fetch memo by id:', error)
      throw error
    }
  },

  // 검색 및 필터링
  async searchMemos(query: string, category?: string): Promise<Memo[]> {
    try {
      let queryBuilder = supabase
        .from('memos')
        .select('*')

      // 카테고리 필터
      if (category && category !== 'all') {
        queryBuilder = queryBuilder.eq('category', category)
      }

      // 텍스트 검색 (제목, 내용, 태그)
      if (query.trim()) {
        const searchTerm = `%${query.toLowerCase()}%`
        queryBuilder = queryBuilder.or(
          `title.ilike.${searchTerm},content.ilike.${searchTerm},tags.cs.{${query.toLowerCase()}}`
        )
      }

      const { data, error } = await queryBuilder
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error searching memos:', error)
        throw error
      }

      return data ? data.map(transformDbMemoToMemo) : []
    } catch (error) {
      console.error('Failed to search memos:', error)
      throw error
    }
  },

  // 모든 메모 삭제 (개발용)
  async clearAllMemos(): Promise<void> {
    try {
      const { error } = await supabase
        .from('memos')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // 모든 메모 삭제

      if (error) {
        console.error('Error clearing all memos:', error)
        throw error
      }
    } catch (error) {
      console.error('Failed to clear all memos:', error)
      throw error
    }
  },

  // 카테고리별 메모 개수 통계
  async getMemoStats(): Promise<Record<string, number>> {
    try {
      const { data, error } = await supabase
        .from('memos')
        .select('category')

      if (error) {
        console.error('Error fetching memo stats:', error)
        throw error
      }

      const stats: Record<string, number> = {}
      data?.forEach((memo) => {
        stats[memo.category] = (stats[memo.category] || 0) + 1
      })

      return stats
    } catch (error) {
      console.error('Failed to fetch memo stats:', error)
      throw error
    }
  },
}