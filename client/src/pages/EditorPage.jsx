import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { postsApi, uploadImage } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Save, Send, Image as ImageIcon, Eye, EyeOff, X, Plus,
  ChevronLeft, Calendar, Tag, Bold, Italic, Code, Quote,
  List, Heading2, Heading3, Minus, Link as LinkIcon, CheckCircle
} from 'lucide-react';
import debounce from 'lodash.debounce';
import { readingTime } from '../lib/utils';

const CATEGORIES = ['General', 'Technology', 'Writing', 'Self Improvement', 'Programming', 'Design', 'Business', 'Science', 'Culture', 'Politics'];

export default function EditorPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const textareaRef = useRef(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [status, setStatus] = useState('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const inlineUploadRef = useRef(null);
  const autoSaveRef = useRef(null);

  useEffect(() => {
    if (!id) return;
    postsApi.get(id).then(res => {
      const p = res.data.post;
      if ((p.author?._id || p.author) !== user?._id && user?.role !== 'admin') {
        toast.error('Unauthorized'); navigate('/'); return;
      }
      setTitle(p.title || ''); setContent(p.content || '');
      setCoverImage(p.coverImage || ''); setCategory(p.category || 'General');
      setTags(p.tags || []); setStatus(p.status || 'draft');
      setScheduledAt(p.scheduledAt ? new Date(p.scheduledAt).toISOString().slice(0, 16) : '');
    }).catch(() => toast.error('Failed to load post'))
      .finally(() => setLoading(false));
  }, [id]);

  // ─── Inline image upload ─────────────────────────────────────────────────
  const handleInlineImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be under 2MB'); return; }
    setInlineUploading(true);
    try {
      const url = await uploadImage(file);
      // Insert markdown image at cursor position
      const ta = textareaRef.current;
      const start = ta?.selectionStart ?? content.length;
      const end = ta?.selectionEnd ?? content.length;
      const mdImg = `\n![Image](${url})\n`;
      setContent(prev => prev.substring(0, start) + mdImg + prev.substring(end));
      toast.success('Image inserted!');
      // Re-focus textarea after insert
      setTimeout(() => { ta?.focus(); ta?.setSelectionRange(start + mdImg.length, start + mdImg.length); }, 50);
    } catch { toast.error('Upload failed'); }
    finally { setInlineUploading(false); if (inlineUploadRef.current) inlineUploadRef.current.value = ''; }
  };

  // ─── Toolbar helpers ─────────────────────────────────────────────────────
  const wrap = (before, after = before, placeholder = 'text') => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = content.substring(start, end) || placeholder;
    const newContent = content.substring(0, start) + before + selected + after + content.substring(end);
    setContent(newContent);
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  const insertLine = (prefix) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const lineStart = content.lastIndexOf('\n', start - 1) + 1;
    const newContent = content.substring(0, lineStart) + prefix + content.substring(lineStart);
    setContent(newContent);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(lineStart + prefix.length, lineStart + prefix.length); }, 0);
  };

  const toolbarActions = [
    { icon: <Bold size={13} />,    label: 'Bold',        action: () => wrap('**', '**', 'bold text') },
    { icon: <Italic size={13} />,  label: 'Italic',      action: () => wrap('*', '*', 'italic text') },
    { icon: <Code size={13} />,    label: 'Code',        action: () => wrap('`', '`', 'code') },
    { icon: <Quote size={13} />,   label: 'Blockquote',  action: () => insertLine('> ') },
    { icon: <Heading2 size={13} />,label: 'H2',          action: () => insertLine('## ') },
    { icon: <Heading3 size={13} />,label: 'H3',          action: () => insertLine('### ') },
    { icon: <List size={13} />,    label: 'List',        action: () => insertLine('- ') },
    { icon: <Minus size={13} />,   label: 'Divider',     action: () => setContent(c => c + '\n\n---\n\n') },
    { icon: <LinkIcon size={13} />,label: 'Link',        action: () => wrap('[', '](url)', 'link text') },
  ];

  const addTag = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const t = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (t && !tags.includes(t) && tags.length < 5) setTags(prev => [...prev, t]);
      setTagInput('');
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Max 2MB'); return; }
    setUploading(true);
    try { setCoverImage(await uploadImage(file)); toast.success('Cover uploaded!'); }
    catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const handleSave = async (publish = false, isAuto = false) => {
    if (!title.trim() || !content.trim()) return;
    if (!publish && !id && isAuto) return; // Don't auto-create posts
    
    if (!isAuto) setSaving(true);
    const data = {
      title, content, coverImage, category, tags,
      status: publish ? 'published' : (scheduledAt ? 'scheduled' : 'draft'),
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
    };
    try {
      if (id) {
        await postsApi.update(id, data);
        if (!isAuto) toast.success(publish ? 'Published!' : 'Draft saved');
        setLastSaved(new Date());
      } else {
        const res = await postsApi.create(data);
        if (!isAuto) toast.success(publish ? 'Published!' : 'Draft saved');
        if (publish) { navigate('/dashboard'); return; }
        navigate(`/edit/${res.data._id}`, { replace: true });
        setLastSaved(new Date());
        return;
      }
      if (publish) navigate('/dashboard');
    } catch (err) {
      if (!isAuto) toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      if (!isAuto) setSaving(false);
    }
  };

  // ─── Auto-save ───────────────────────────────────────────────────────────
  useEffect(() => {
    autoSaveRef.current = debounce(() => handleSave(false, true), 30000);
    return () => autoSaveRef.current?.cancel();
  }, [title, content, coverImage, category, tags, scheduledAt, id]);

  useEffect(() => {
    if (id && (title || content)) {
      autoSaveRef.current?.();
    }
  }, [title, content, coverImage, category, tags, scheduledAt]);

  const wc = content.trim().split(/\s+/).filter(Boolean).length;
  const rt = readingTime(content);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-7 h-7 rounded-full border-2 animate-spin"
        style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  );

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      {/* Editor top bar */}
      <div className="sticky top-14 z-30 px-4 sm:px-6 h-12 flex items-center justify-between gap-4"
        style={{ background: 'rgba(12,14,20,0.9)', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="btn btn-ghost p-1.5">
            <ChevronLeft size={16} />
          </Link>
          <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
            {wc} words · {rt} min read
            {lastSaved && <span className="ml-3 inline-flex items-center gap-1"><CheckCircle size={10} className="text-green-500" /> Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPreview(p => !p)} className="btn btn-ghost text-xs">
            {preview ? <EyeOff size={13} /> : <Eye size={13} />}
            {preview ? 'Edit' : 'Preview'}
          </button>
          <button onClick={() => handleSave(false)} disabled={saving} className="btn btn-outline text-xs">
            <Save size={13} /> Draft
          </button>
          <button onClick={() => handleSave(true)} disabled={saving} className="btn btn-primary text-xs">
            <Send size={13} /> {id && status === 'published' ? 'Update' : 'Publish'}
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {preview ? (
          <div className="max-w-2xl mx-auto animate-fade-in">
            {coverImage && <img src={coverImage} alt="" className="w-full rounded-xl mb-8 max-h-80 object-cover" />}
            <div className="flex flex-wrap gap-2 mb-4">
              {status && <span className="badge badge-accent capitalize">{status}</span>}
              {category && <span className="badge">{category}</span>}
            </div>
            <h1 className="font-display font-extrabold mb-8 leading-none"
              style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', color: 'var(--text)' }}>
              {title || 'Untitled'}
            </h1>
            <div className="prose-ink">
              <ReactMarkdown>{content || '*Nothing written yet…*'}</ReactMarkdown>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
            {/* Editor column */}
            <div className="lg:col-span-2 space-y-4">
              {/* Cover image */}
              {coverImage ? (
                <div className="relative group rounded-xl overflow-hidden">
                  <img src={coverImage} alt="" className="w-full h-48 object-cover" />
                  <button onClick={() => setCoverImage('')}
                    className="absolute top-3 right-3 btn btn-ghost p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 h-20 rounded-xl border border-dashed cursor-pointer transition-colors hover:border-[var(--accent)]"
                  style={{ borderColor: 'var(--border)' }}>
                  <ImageIcon size={16} style={{ color: 'var(--text-dim)' }} />
                  <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
                    {uploading ? 'Uploading…' : 'Add cover image'}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} disabled={uploading} />
                </label>
              )}

              {/* Title */}
              <textarea
                className="w-full resize-none border-0 outline-none font-display font-extrabold leading-tight"
                style={{ fontSize: 'clamp(1.5rem, 4vw, 2rem)', background: 'transparent', color: 'var(--text)', minHeight: '3em', letterSpacing: '-0.02em' }}
                placeholder="Title…"
                value={title}
                onChange={e => setTitle(e.target.value)}
                rows={2}
              />

              {/* Markdown toolbar */}
              <div className="flex items-center gap-0.5 flex-wrap p-1.5 rounded-lg"
                style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                {toolbarActions.map(a => (
                  <button key={a.label} onClick={a.action} title={a.label}
                    className="btn btn-ghost p-1.5 text-xs rounded-md"
                    style={{ minWidth: 28, minHeight: 28 }}>
                    {a.icon}
                  </button>
                ))}
                {/* Inline image insert */}
                <label title="Insert image" className="btn btn-ghost p-1.5 rounded-md cursor-pointer"
                  style={{ minWidth: 28, minHeight: 28, color: inlineUploading ? 'var(--accent)' : 'var(--text-muted)' }}>
                  <ImageIcon size={13} />
                  <input ref={inlineUploadRef} type="file" accept="image/*" className="hidden"
                    onChange={handleInlineImage} disabled={inlineUploading} />
                </label>
                <span className="ml-auto text-xs px-2" style={{ color: 'var(--text-dim)' }}>
                  Markdown
                </span>
              </div>

              {/* Content */}
              <textarea
                ref={textareaRef}
                className="w-full resize-none border-0 outline-none"
                style={{ fontSize: '1rem', background: 'transparent', color: 'var(--text)', minHeight: '520px', lineHeight: '1.85', fontFamily: 'Inter, sans-serif' }}
                placeholder="Tell your story… use the toolbar or write raw markdown."
                value={content}
                onChange={e => setContent(e.target.value)}
              />
            </div>

            {/* Settings panel */}
            <div className="space-y-4">
              <div className="card space-y-5 sticky top-28">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-dim)' }}>
                  Post settings
                </p>

                {/* Status */}
                <div>
                  <label className="label">Status</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {['draft', 'published', 'scheduled'].map(s => (
                      <button key={s} onClick={() => setStatus(s)}
                        className={`badge capitalize cursor-pointer transition-all ${status === s ? 'badge-accent' : ''}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {status === 'scheduled' && (
                  <div>
                    <label className="label"><Calendar size={11} className="inline mr-1" />Publish at</label>
                    <input type="datetime-local" className="input text-xs"
                      value={scheduledAt} onChange={e => setScheduledAt(e.target.value)}
                      min={new Date().toISOString().slice(0, 16)} />
                  </div>
                )}

                {/* Category */}
                <div>
                  <label className="label">Category</label>
                  <select className="input text-xs" value={category} onChange={e => setCategory(e.target.value)}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {/* Tags */}
                <div>
                  <label className="label"><Tag size={11} className="inline mr-1" />Tags (max 5)</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {tags.map(t => (
                      <span key={t} className="badge badge-accent flex items-center gap-1">
                        #{t}
                        <button onClick={() => setTags(p => p.filter(x => x !== t))} className="hover:opacity-60">
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                  {tags.length < 5 && (
                    <input className="input text-xs" placeholder="Type tag + Enter"
                      value={tagInput} onChange={e => setTagInput(e.target.value)}
                      onKeyDown={addTag} />
                  )}
                </div>

                <div className="text-xs pt-1" style={{ color: 'var(--text-dim)' }}>
                  {rt} min read · {wc} words
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
