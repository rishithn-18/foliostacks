
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import UploadNote from './UploadNote'
import '../Dashboard.css'

function Dashboard() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [message, setMessage] = useState('')

  const [page, setPage] = useState('home')
  const [selectedSubject, setSelectedSubject] = useState('')

  const [search, setSearch] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSubject, setEditSubject] = useState('')
  const [editContent, setEditContent] = useState('')

  const defaultSubjects = [
    'C Programming',
    'Mathematics',
    'Computer Organization',
    'Linux',
    'Digital Logic',
    'DBMS',
    'Other'
  ]

  const subjects = [
    ...new Set([
      ...defaultSubjects,
      ...notes.map(note => note.subject).filter(Boolean)
    ])
  ]

  useEffect(() => {
    checkAdmin()
    fetchNotes()
  }, [])

  async function checkAdmin() {
    const { data, error } = await supabase.rpc(
      'is_foliostack_admin'
    )

    if (error) {
      console.error(error.message)
      return
    }

    setIsAdmin(data === true)
  }

  async function fetchNotes() {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
    } else {
      setNotes(data || [])
    }

    setLoading(false)
  }

  function openSubject(subject) {
    setSelectedSubject(subject)
    setSearch('')
    setMessage('')
    setEditingId(null)
    setPage('subject')
  }

  function backToDashboard() {
    setPage('home')
    setSelectedSubject('')
    setSearch('')
    setEditingId(null)
    setMessage('')
  }

  async function openFile(filePath) {
    const { data, error } = await supabase.storage
      .from('notes-files')
      .createSignedUrl(filePath, 60)

    if (error) {
      setMessage(error.message)
      return
    }

    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  function startEditing(note) {
    setEditingId(note.id)
    setEditTitle(note.title)
    setEditSubject(note.subject)
    setEditContent(note.content)
    setMessage('')
  }

  async function saveEdit(noteId) {
    const { error } = await supabase
      .from('notes')
      .update({
        title: editTitle,
        subject: editSubject,
        content: editContent
      })
      .eq('id', noteId)

    if (error) {
      setMessage(error.message)
    } else {
      setEditingId(null)
      setMessage('Note updated successfully!')
      await fetchNotes()
    }
  }

  async function deleteNote(note) {
    if (!isAdmin) return

    const confirmed = window.confirm(
      `Delete "${note.title}" permanently?`
    )

    if (!confirmed) return

    setMessage('')

    if (note.file_path) {
      const { error } = await supabase.storage
        .from('notes-files')
        .remove([note.file_path])

      if (error) {
        setMessage(error.message)
        return
      }
    }

    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', note.id)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Note deleted successfully!')
      await fetchNotes()
    }
  }

  async function logout() {
    await supabase.auth.signOut()
  }

  const visibleNotes = notes
    .filter(note => note.subject === selectedSubject)
    .filter(note =>
      `${note.title} ${note.subject} ${note.content}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )

  // UPLOAD PAGE
  if (page === 'upload') {
    return (
      <div className="dashboard">
        <header className="dash-header">
          <h1>FolioStack<span>.</span></h1>
          <button onClick={logout}>Log out</button>
        </header>

        <UploadNote
          onBack={() => setPage(selectedSubject ? 'subject' : 'home')}
          onSaved={async () => {
            await fetchNotes()
            setPage(selectedSubject ? 'subject' : 'home')
          }}
        />
      </div>
    )
  }

  return (
    <div className="dashboard">

      <header className="dash-header">
        <h1>FolioStack<span>.</span></h1>
        <button onClick={logout}>Log out</button>
      </header>

      <main className="dash-main">

        {/* MAIN DASHBOARD */}
        {page === 'home' && (
          <>
            <h2>Your notes, all in one place.</h2>
            <p>Keep your important study materials safe.</p>

            {isAdmin && <p>Admin access enabled</p>}

            <button
              className="upload-page-button"
              onClick={() => setPage('upload')}
            >
              + Upload New Notes
            </button>

            <section className="notes-section">
              <h3>My Subjects</h3>

              <div className="subject-grid">

                {subjects.map(subject => (
                  <button
                    key={subject}
                    onClick={() => openSubject(subject)}
                  >
                    {subject}
                    <span>
                      {notes.filter(
                        note => note.subject === subject
                      ).length} notes
                    </span>
                  </button>
                ))}

              </div>
            </section>
          </>
        )}

        {/* DEDICATED SUBJECT PAGE */}
        {page === 'subject' && (
          <>
            <button onClick={backToDashboard}>
              ← Back to Dashboard
            </button>

           <div className="subject-page-header">

  <div className="subject-heading">
    <span className="subject-label">SUBJECT WORKSPACE</span>

    <h2>{selectedSubject}</h2>

    <p>
      {visibleNotes.length} notes in this subject
    </p>
  </div>

  <button
    className="upload-page-button"
    onClick={() => setPage('upload')}
  >
    + Add Note
  </button>

</div>

            <section className="notes-section">

              <h3>{selectedSubject} Notes</h3>

              <input
                className="search-input"
                type="text"
                placeholder={`Search ${selectedSubject} notes...`}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              {message && <p>{message}</p>}

              {loading ? (
                <p>Loading notes...</p>
              ) : (
                <div className="notes-grid">

                  {visibleNotes.map(note => (
                    <article className="note-card" key={note.id}>

                      {editingId === note.id ? (
                        <div className="edit-form">

                          <input
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            placeholder="Note title"
                          />

                          <input
                            value={editSubject}
                            onChange={e => setEditSubject(e.target.value)}
                            placeholder="Subject"
                          />

                          <textarea
                            value={editContent}
                            onChange={e => setEditContent(e.target.value)}
                            rows="5"
                          />

                          <button onClick={() => saveEdit(note.id)}>
                            Save changes
                          </button>

                          <button onClick={() => setEditingId(null)}>
                            Cancel
                          </button>

                        </div>
                      ) : (
                        <>
                          <h4>{note.title}</h4>
                          <p>{note.subject}</p>
                          <p>{note.content}</p>

                          {note.file_path && (
                            <button
                              onClick={() => openFile(note.file_path)}
                            >
                              Open attachment
                            </button>
                          )}

                          <button onClick={() => startEditing(note)}>
                            Edit note
                          </button>

                          {isAdmin && (
                            <button onClick={() => deleteNote(note)}>
                              Delete note
                            </button>
                          )}
                        </>
                      )}

                    </article>
                  ))}

                </div>
              )}

              {!loading && visibleNotes.length === 0 && (
                <p>No notes found in this subject.</p>
              )}

            </section>
          </>
        )}

      </main>
    </div>
  )
}

export default Dashboard
