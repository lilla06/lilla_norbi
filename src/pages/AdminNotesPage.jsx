import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminModal from '../components/AdminModal'
import { supabase } from '../lib/supabase'

function isAdmin(user) {
  return user?.app_metadata?.role === 'admin'
}

function formatDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat('hu-HU', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export default function AdminNotesPage() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedNote, setSelectedNote] = useState(null)
  const [draft, setDraft] = useState({ title: '', content: '' })
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    async function loadNotes() {
      const { data: userData } = await supabase.auth.getUser()
      const user = userData.user

      if (!user) {
        navigate('/login')
        return
      }

      if (!isAdmin(user)) {
        setStatusMessage('Ehhez az oldalhoz admin jogosultság szükséges.')
        setIsLoading(false)
        return
      }

      setHasAccess(true)
      const { data, error } = await supabase
        .from('admin_notes')
        .select('id, title, content, is_pinned, created_at, updated_at')

      if (error) {
        setStatusMessage(`Nem sikerült betölteni a jegyzeteket: ${error.message}`)
      } else {
        setNotes(data || [])
      }

      setIsLoading(false)
    }

    loadNotes()
  }, [navigate])

  const sortedFilteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return notes
      .filter((note) => {
        if (!query) return true
        return `${note.title} ${note.content}`.toLowerCase().includes(query)
      })
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      })
  }, [notes, searchQuery])

  function openNewNote() {
    setSelectedNote(null)
    setDraft({ title: '', content: '' })
    setStatusMessage('')
    setIsEditorOpen(true)
  }

  function openNote(note) {
    setSelectedNote(note)
    setDraft({ title: note.title, content: note.content })
    setStatusMessage('')
    setIsEditorOpen(true)
  }

  function closeEditor() {
    if (!isSaving) {
      setIsEditorOpen(false)
      setSelectedNote(null)
    }
  }

  async function saveNote() {
    const title = draft.title.trim()
    const content = draft.content.trim()

    if (!title) {
      setStatusMessage('Adj címet a jegyzetnek.')
      return
    }

    setIsSaving(true)
    setStatusMessage('')

    if (selectedNote) {
      const { data, error } = await supabase
        .from('admin_notes')
        .update({ title, content })
        .eq('id', selectedNote.id)
        .select('id, title, content, is_pinned, created_at, updated_at')
        .single()

      if (error) {
        setStatusMessage(`Nem sikerült menteni a jegyzetet: ${error.message}`)
      } else {
        setNotes((current) => current.map((note) => (note.id === data.id ? data : note)))
        setSelectedNote(data)
        setIsEditorOpen(false)
      }
    } else {
      const { data: userData } = await supabase.auth.getUser()
      const { data, error } = await supabase
        .from('admin_notes')
        .insert({
          title,
          content,
          is_pinned: false,
          created_by: userData.user?.id || null,
        })
        .select('id, title, content, is_pinned, created_at, updated_at')
        .single()

      if (error) {
        setStatusMessage(`Nem sikerült létrehozni a jegyzetet: ${error.message}`)
      } else {
        setNotes((current) => [data, ...current])
        setIsEditorOpen(false)
      }
    }

    setIsSaving(false)
  }

  async function togglePinned(note) {
    const { data, error } = await supabase
      .from('admin_notes')
      .update({ is_pinned: !note.is_pinned })
      .eq('id', note.id)
      .select('id, title, content, is_pinned, created_at, updated_at')
      .single()

    if (error) {
      setStatusMessage(`Nem sikerült módosítani a kitűzést: ${error.message}`)
      return
    }

    setNotes((current) => current.map((item) => (item.id === data.id ? data : item)))
  }

  async function deleteNote() {
    if (!selectedNote) return
    setIsSaving(true)

    const { error } = await supabase
      .from('admin_notes')
      .delete()
      .eq('id', selectedNote.id)

    if (error) {
      setStatusMessage(`Nem sikerült törölni a jegyzetet: ${error.message}`)
    } else {
      setNotes((current) => current.filter((note) => note.id !== selectedNote.id))
      setIsEditorOpen(false)
      setSelectedNote(null)
    }

    setIsSaving(false)
  }

  if (isLoading) {
    return (
      <main className="auth-page">
        <section className="auth-card admin-card">
          <p className="eyebrow">Admin</p>
          <h1>Jegyzetek</h1>
          <p>Betöltés...</p>
        </section>
      </main>
    )
  }

  if (!hasAccess) {
    return (
      <main className="auth-page">
        <section className="auth-card admin-card">
          <p className="eyebrow">Admin</p>
          <h1>Jegyzetek</h1>
          {statusMessage && <p className="form-message">{statusMessage}</p>}
        </section>
      </main>
    )
  }

  return (
    <main className="auth-page">
      <section className="auth-card admin-card notes-admin-card">
        <p className="eyebrow">Admin</p>
        <h1>Jegyzetek</h1>

        <div className="notes-toolbar">
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Keresés cím vagy szöveg alapján..."
            aria-label="Jegyzetek keresése"
          />
          <button type="button" onClick={openNewNote}>Új jegyzet</button>
        </div>

        {statusMessage && <p className="form-message">{statusMessage}</p>}

        {sortedFilteredNotes.length === 0 ? (
          <p className="notes-empty">{searchQuery ? 'Nincs találat.' : 'Még nincs egy jegyzet sem.'}</p>
        ) : (
          <div className="notes-grid">
            {sortedFilteredNotes.map((note) => (
              <article className={`note-card ${note.is_pinned ? 'is-pinned' : ''}`} key={note.id}>
                <button
                  type="button"
                  className="note-pin"
                  onClick={() => togglePinned(note)}
                  aria-label={note.is_pinned ? 'Jegyzet kitűzésének megszüntetése' : 'Jegyzet kitűzése'}
                  title={note.is_pinned ? 'Kitűzés megszüntetése' : 'Kitűzés'}
                >
                  {note.is_pinned ? '★' : '☆'}
                </button>
                <button type="button" className="note-card-open" onClick={() => openNote(note)}>
                  <h2>{note.title}</h2>
                  <p>{note.content || 'Üres jegyzet'}</p>
                  <time>{formatDate(note.updated_at)}</time>
                </button>
              </article>
            ))}
          </div>
        )}

        {isEditorOpen && (
          <AdminModal
            title={selectedNote ? 'Jegyzet szerkesztése' : 'Új jegyzet'}
            titleId="notes-editor-title"
            className="is-wide notes-editor-modal"
            onClose={closeEditor}
            actions={
              <>
                {selectedNote && (
                  <button type="button" className="notes-delete-button" onClick={deleteNote} disabled={isSaving}>
                    Törlés
                  </button>
                )}
                <button type="button" onClick={saveNote} disabled={isSaving}>
                  {isSaving ? 'Mentés...' : 'Mentés'}
                </button>
                <button type="button" onClick={closeEditor} disabled={isSaving}>Mégse</button>
              </>
            }
          >
            {statusMessage && <p className="form-message">{statusMessage}</p>}
            <label>
              Cím
              <input
                type="text"
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="Jegyzet címe"
                autoFocus
              />
            </label>
            <label>
              Jegyzet
              <textarea
                value={draft.content}
                onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))}
                placeholder="Írd ide a jegyzetet..."
              />
            </label>
          </AdminModal>
        )}
      </section>
    </main>
  )
}
