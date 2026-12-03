import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'

function UploadNote({ onBack, onSaved }) {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [content, setContent] = useState('')
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function addNote(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const { data: { user } } = await supabase.auth.getUser()

      let filePath = null

      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        filePath = `${user.id}/${Date.now()}-${safeName}`

        const { error } = await supabase.storage
          .from('notes-files')
          .upload(filePath, file)

        if (error) throw error
      }

      const { error } = await supabase.from('notes').insert({
        title,
        subject,
        content,
        user_id: user.id,
        file_path: filePath,
      })

      if (error) throw error

      setMessage('Note uploaded successfully!')
      onSaved()
    } catch (error) {
      setMessage(error.message)
    }

    setSaving(false)
  }

  return (
    <main className="dash-main">
      <button onClick={onBack}>← Back to Dashboard</button>

      <h2>Upload New Note</h2>
      <p>Store your important study materials safely.</p>

      <form className="note-form" onSubmit={addNote}>
        <input
          placeholder="Note title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />

      <select
  value={subject}
  onChange={e => setSubject(e.target.value)}
  required
>
  <option value="">Choose a subject</option>
  <option value="C Programming">C Programming</option>
  <option value="Mathematics">Mathematics</option>
  <option value="Computer Organization">Computer Organization</option>
  <option value="Linux">Linux</option>
  
  <option value="BEE">BEE</option>
  <option value="Other">Other</option>
</select>
        <textarea
          placeholder="Write your notes here..."
          value={content}
          onChange={e => setContent(e.target.value)}
          rows="7"
          required
        />

        <label className="file-label">
          Attach a file (optional)
          <input
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            onChange={e => setFile(e.target.files[0] || null)}
          />
        </label>

        {file && <p>Selected: {file.name}</p>}

        <button type="submit" disabled={saving}>
          {saving ? 'Uploading...' : 'Save Note'}
        </button>

        {message && <p>{message}</p>}
      </form>
    </main>
  )
}

export default UploadNote