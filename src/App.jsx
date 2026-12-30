
import { useState, useEffect } from 'react'
import {
  Film, Clapperboard, LayoutDashboard, FolderOpen,
  Users, Settings, Plus, Sparkles, Play,
  Clock, WandSparkles, Menu, X, Video
} from 'lucide-react'

function openCinemaImageDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dammy-vibes-cinema-images', 3)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains('portraits')) {
        db.createObjectStore('portraits', { keyPath: 'key' })
      }

      if (!db.objectStoreNames.contains('scenes')) {
        db.createObjectStore('scenes', { keyPath: 'key' })
      }

      if (!db.objectStoreNames.contains('videos')) {
        db.createObjectStore('videos', { keyPath: 'key' })
      }

      if (!db.objectStoreNames.contains('dialogue')) {
        db.createObjectStore('dialogue', { keyPath: 'key' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function saveCinemaPortraits(images) {
  const db = await openCinemaImageDB()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('portraits', 'readwrite')
    const store = transaction.objectStore('portraits')

    Object.entries(images).forEach(([key, image]) => {
      store.put({ key, image })
    })

    transaction.oncomplete = () => {
      db.close()
      resolve()
    }

    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

async function loadCinemaPortraits() {
  const db = await openCinemaImageDB()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('portraits', 'readonly')
    const request = transaction.objectStore('portraits').getAll()

    request.onsuccess = () => {
      const images = {}
      request.result.forEach(item => {
        images[item.key] = item.image
      })
      db.close()
      resolve(images)
    }

    request.onerror = () => {
      db.close()
      reject(request.error)
    }
  })
}
async function saveCinemaSceneImages(images) {
  const db = await openCinemaImageDB()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('scenes', 'readwrite')
    const store = transaction.objectStore('scenes')

    Object.entries(images).forEach(([key, image]) => {
      store.put({ key, image })
    })

    transaction.oncomplete = () => {
      db.close()
      resolve()
    }

    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

async function loadCinemaSceneImages() {
  const db = await openCinemaImageDB()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('scenes', 'readonly')
    const request = transaction.objectStore('scenes').getAll()

    request.onsuccess = () => {
      const images = {}
      request.result.forEach(item => {
        images[item.key] = item.image
      })
      db.close()
      resolve(images)
    }

    request.onerror = () => {
      db.close()
      reject(request.error)
    }
  })
}
function saveCinemaMedia(storeName, items) {
  return openCinemaImageDB().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite')
    const store = transaction.objectStore(storeName)

    store.clear()

    Object.entries(items).forEach(([key, value]) => {
      store.put({ key, value })
    })

    transaction.oncomplete = () => resolve(true)
    transaction.onerror = () => reject(transaction.error)
  }))
}

function loadCinemaMedia(storeName) {
  return openCinemaImageDB().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).getAll()

    request.onsuccess = () => {
      const items = {}
      request.result.forEach(item => {
        items[item.key] = item.value
      })
      resolve(items)
    }

    request.onerror = () => reject(request.error)
  }))
}
export default function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [story, setStory] = useState('')
  const [projectName, setProjectName] = useState('')
  const [projects, setProjects] = useState([])
  const [menuOpen, setMenuOpen] = useState(false)
  const [genre, setGenre] = useState('Drama')
  const [filmLength, setFilmLength] = useState('10 minutes')
  const [tone, setTone] = useState('Cinematic')
  const [generating, setGenerating] = useState(false)
  const [apiError, setApiError] = useState('')
  const [promptResult, setPromptResult] = useState('')
  const [characters, setCharacters] = useState([])
const [charactersLoading, setCharactersLoading] = useState(false)
const [charactersError, setCharactersError] = useState('')
  const [characterImages, setCharacterImages] = useState({})
const [imageLoading, setImageLoading] = useState({})
  const [scenes, setScenes] = useState([])
const [scenesLoading, setScenesLoading] = useState(false)
const [scenesError, setScenesError] = useState('')
  const [sceneImages, setSceneImages] = useState({})
const [sceneImageLoading, setSceneImageLoading] = useState({})
  const [videoSceneIndex, setVideoSceneIndex] = useState(0)
const [videoPlaying, setVideoPlaying] = useState(false)
  const [dialogueAudio, setDialogueAudio] = useState({})
  const [generatedVideos, setGeneratedVideos] = useState({})
const [dialogueLoading, setDialogueLoading] = useState({})
const [dialogueError, setDialogueError] = useState('')
  const [videoGenerating, setVideoGenerating] = useState(false)
const [videoStatus, setVideoStatus] = useState('')
    // Restore saved studio work when the app opens.
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dammy-vibes-cinema-project')

      if (saved) {
        const data = JSON.parse(saved)

        setStory(data.story || '')
        setProjectName(data.projectName || '')
        setProjects(data.projects || [])
        setGenre(data.genre || 'Drama')
        setFilmLength(data.filmLength || '10 minutes')
        setTone(data.tone || 'Cinematic')
        setPromptResult(data.promptResult || '')
        setCharacters(data.characters || [])
        setScenes(data.scenes || [])
      }
    } catch (error) {
      console.error('Could not restore saved studio work:', error)
    }
  }, [])

  // Automatically save changes.
  useEffect(() => {
    const savedData = {
      story,
      projectName,
      projects,
      genre,
      filmLength,
      tone,
      promptResult,
      characters,
      scenes
    }

    try {
      localStorage.setItem(
        'dammy-vibes-cinema-project',
        JSON.stringify(savedData)
      )
    } catch (error) {
      console.error('Could not save studio work:', error)
    }
  }, [
    story,
    projectName,
    projects,
    genre,
    filmLength,
    tone,
    promptResult,
    characters,
    scenes
  ])
  
  // Restore generated character portraits.
  useEffect(() => {
    loadCinemaPortraits()
      .then(images => setCharacterImages(images))
      .catch(error => {
        console.error('Could not restore portraits:', error)
      })
  }, [])

  // Automatically save generated portraits.
  useEffect(() => {
    if (Object.keys(characterImages).length === 0) return

    saveCinemaPortraits(characterImages).catch(error => {
      console.error('Could not save portraits:', error)
    })
  }, [characterImages])
// Restore generated scene images.
useEffect(() => {
  loadCinemaSceneImages()
    .then(images => setSceneImages(images))
    .catch(error => {
      console.error('Could not restore scene images:', error)
    })
}, [])

// Automatically save generated scene images.
useEffect(() => {
  if (Object.keys(sceneImages).length === 0) return

  saveCinemaSceneImages(sceneImages).catch(error => {
    console.error('Could not save scene images:', error)
  })
}, [sceneImages])
// Restore saved generated videos.
useEffect(() => {
  loadCinemaMedia('videos')
    .then(videos => setGeneratedVideos(videos))
    .catch(error => {
      console.error('Could not restore videos:', error)
    })
}, [])

// Automatically save generated videos.
useEffect(() => {
  if (Object.keys(generatedVideos).length === 0) return

  saveCinemaMedia('videos', generatedVideos).catch(error => {
    console.error('Could not save videos:', error)
  })
}, [generatedVideos])

// Restore saved dialogue audio.
useEffect(() => {
  loadCinemaMedia('dialogue')
    .then(audio => setDialogueAudio(audio))
    .catch(error => {
      console.error('Could not restore dialogue audio:', error)
    })
}, [])

// Automatically save dialogue audio.
useEffect(() => {
  if (Object.keys(dialogueAudio).length === 0) return

  saveCinemaMedia('dialogue', dialogueAudio).catch(error => {
    console.error('Could not save dialogue audio:', error)
  })
}, [dialogueAudio])
  const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'My Projects', icon: FolderOpen },
  { name: 'Story Studio', icon: Clapperboard },
  { name: 'Scenes', icon: Clapperboard },
  { name: 'Video Studio', icon: Video },
  { name: 'Characters', icon: Users },
  { name: 'Settings', icon: Settings }
]

  function createProject() {
    if (!projectName.trim()) return

    setProjects([
      ...projects,
      {
        id: Date.now(),
        name: projectName.trim(),
        story: '',
        status: 'Planning'
      }
    ])

    setProjectName('')
    setActivePage('My Projects')
  }

  
  async function generateScreenplay() {
    if (story.trim().length < 20) {
      setApiError('Please write at least 20 characters for your story idea.')
      return
    }

    setGenerating(true)
    setApiError('')
    setPromptResult('')

    try {
      const response = await fetch(
        'https://dammy-vibes-cinema-api.onrender.com/api/cinema/screenplay',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idea: story.trim(),
            genre,
            length: filmLength,
            tone
          })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.ok) {
        throw new Error(
          data.errors?.join(' ') || data.error || 'Could not prepare your screenplay.'
        )
      }

      setPromptResult(data.screenplay || '')
      setProjects(current => [
        ...current,
        {
          id: Date.now(),
          name: projectName.trim() || 'Untitled Cinema Story',
          story: story.trim(),
          status: 'Screenplay prompt prepared'
        }
      ])
    } catch (error) {
      setApiError(
        error.message || 'Connection failed. Please try again when the backend is available.'
      )
    } finally {
      setGenerating(false)
    }
  }
  async function generateCharacters() {
    if (!promptResult) {
      setCharactersError('Generate a screenplay first.')
      return
    }

    setCharactersLoading(true)
    setCharactersError('')

    try {
      const response = await fetch(
        'https://dammy-vibes-cinema-api.onrender.com/api/cinema/characters',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            screenplay: promptResult
          })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Character generation failed.')
      }

      setCharacters(data.characters || [])
      setActivePage('Characters')
    } catch (error) {
      setCharactersError(error.message || 'Could not generate characters.')
    } finally {
      setCharactersLoading(false)
    }
  }
  async function generateCharacterImage(character, index) {
    const imageKey = `${character.name}-${index}`

    setImageLoading(current => ({ ...current, [imageKey]: true }))
    setCharactersError('')

    try {
      const response = await fetch(
        'https://dammy-vibes-cinema-api.onrender.com/api/cinema/character-image',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ character })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.ok || !data.imageDataUrl) {
        throw new Error(data.error || 'Character image generation failed.')
      }

      setCharacterImages(current => ({
        ...current,
        [imageKey]: data.imageDataUrl
      }))
    } catch (error) {
      setCharactersError(error.message || 'Could not generate character image.')
    } finally {
      setImageLoading(current => ({ ...current, [imageKey]: false }))
    }
  }
  
async function generateSceneImage(scene, index) {
  const imageKey = `scene-${scene.scene_number || index}`

  setSceneImageLoading(current => ({
    ...current,
    [imageKey]: true
  }))

  setScenesError('')

  try {
    const response = await fetch(
      'https://dammy-vibes-cinema-api.onrender.com/api/cinema/scene-image',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene,
          characters
        })
      }
    )

    const data = await response.json()

    if (!response.ok || !data.ok || !data.imageDataUrl) {
      throw new Error(data.error || 'Scene image generation failed.')
    }

    setSceneImages(current => ({
      ...current,
      [imageKey]: data.imageDataUrl
    }))
  } catch (error) {
    setScenesError(error.message || 'Could not generate scene image.')
  } finally {
    setSceneImageLoading(current => ({
      ...current,
      [imageKey]: false
    }))
  }
}

  async function generateScenes() {
  if (!promptResult) {
    setScenesError('Generate a screenplay first.')
    return
  }

  setScenesLoading(true)
  setScenesError('')
  setScenes([])

  try {
    const response = await fetch(
      'https://dammy-vibes-cinema-api.onrender.com/api/cinema/generate-scenes',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          screenplay: promptResult
        })
      }
    )

    const data = await response.json()

    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Scene generation failed.')
    }

    setScenes(data.scenes || [])
    setActivePage('Scenes')
  } catch (error) {
    setScenesError(error.message || 'Could not generate scenes.')
  } finally {
    setScenesLoading(false)
  }
  }
async function generateSceneVideo() {
  const scene = scenes[videoSceneIndex]

  if (!scene) {
    setVideoStatus('Select a scene first.')
    return
  }

  const imageKey = `scene-${scene.scene_number || videoSceneIndex}`
  const imageDataUrl = sceneImages[imageKey]

  setVideoStatus('')

  if (!imageDataUrl) {
    setVideoStatus('Generate a scene image first.')
    return
  }

  const prompt = String(
    scene.video_prompt || scene.action || ''
  ).trim()

  if (!prompt) {
    setVideoStatus('This scene has no video prompt.')
    return
  }

  setVideoGenerating(true)
  setVideoStatus('Preparing your scene for video generation...')

  try {
    const response = await fetch(
      'https://dammy-vibes-cinema-api.onrender.com/api/cinema/hf-video',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageDataUrl,
          prompt: `${prompt}. Create realistic cinematic movement, natural human expressions, believable physical motion and professional film lighting. Preserve the appearance of the people in the reference image.`
        })
      }
    )

    const result = await response.json()

    if (!response.ok || !result.ok) {
      throw new Error(
        result.error || 'Video generation failed.'
      )
    }

    if (!result.videoUrl) {
      throw new Error(
        'Video generation finished but no video URL was returned.'
      )
    }

    const videoKey = `scene-${scene.scene_number || videoSceneIndex}`

    setGeneratedVideos(current => ({
      ...current,
      [videoKey]: result.videoUrl
    }))

    setVideoStatus('Your scene video is ready.')

  } catch (error) {
    setVideoStatus(
      error.message || 'Could not generate your scene video.'
    )
  } finally {
    setVideoGenerating(false)
  }
}

const videoKey = `scene-${scene.scene_number || videoSceneIndex}`

setGeneratedVideos(current => ({
  ...current,
  [videoKey]: result.videoUrl
}))

setVideoStatus('Your scene video is ready.')

  } catch (error) {
    setVideoError(
      error.message || 'Could not generate your scene video.'
    )
    setVideoStatus('')
  } finally {
    setVideoGenerating(false)
  }
}
  async function generateSceneDialogue(scene, index) {
    const key = `scene-${scene.scene_number || index}`

    setDialogueLoading(current => ({ ...current, [key]: true }))
    setDialogueError('')

    try {
      const raw = String(scene.dialogue || '')

      const lines = raw
        .split(/\n/)
        .map(line => line.trim())
        .filter(Boolean)
        .map(line => {
          const match = line.match(/^([^:]+):\s*(.+)$/)
          if (!match) return null

          return {
            character: match[1].trim(),
            text: match[2].trim()
          }
        })
        .filter(line =>
          line &&
          (line.character.toLowerCase().includes('mama nkechi') ||
           line.character.toLowerCase().includes('chidi'))
        )

      if (lines.length === 0) {
        throw new Error(
          'No Mama Nkechi or Chidi dialogue found. Dialogue must use Character: spoken words.'
        )
      }

      const response = await fetch(
        'https://dammy-vibes-cinema-api.onrender.com/api/cinema/dialogue-audio',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dialogue: lines })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Voice generation failed.')
      }

      setDialogueAudio(current => ({
        ...current,
        [key]: data.dialogue
      }))
    } catch (error) {
      setDialogueError(error.message || 'Could not generate dialogue audio.')
    } finally {
      setDialogueLoading(current => ({
        ...current,
        [key]: false
      }))
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon">
            <Film size={25} />
          </div>
          <div>
            <h2>DAMMY VIBES</h2>
            <span>CINEMA AI</span>
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {navigation.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? 'active' : ''}`}
                onClick={() => {
                  setActivePage(item.name)
                  setMenuOpen(false)
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="cinema-promo">
            <Sparkles size={22} />
            <h3>Your story deserves a cinema.</h3>
            <p>Turn your imagination into unforgettable films.</p>
          </div>
          <div className="sidebar-footer">
            <div className="profile-avatar">DV</div>
            <div>
              <strong>Studio Creator</strong>
              <span>Personal Workspace</span>
            </div>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />
      )}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <div className="breadcrumb">
            <span>DAMMY VIBES CINEMA AI</span>
            <span className="breadcrumb-separator">/</span>
            <strong>{activePage}</strong>
          </div>
          <div className="topbar-right">
            <span className="status-dot"></span>
            <span>STUDIO READY</span>
          </div>
        </header>

        <div className="content">
          {activePage === 'Dashboard' && (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <Sparkles size={15} /> YOUR PERSONAL FILM STUDIO
                  </div>
                  <h1>Welcome to your <span>cinema.</span></h1>
                  <p>Your imagination. Your story. Your cinema.</p>
                </div>
                <div className="welcome-art">
                  <Clapperboard size={66} strokeWidth={1.1} />
                </div>
              </section>

              <section className="hero-card">
                <div className="hero-content">
                  <div className="hero-tag">
                    <WandSparkles size={15} /> AI FILM CREATION
                  </div>
                  <h2>Every great film<br />starts with an idea.</h2>
                  <p>Bring your imagination to life. Start with a story and build your own cinematic world.</p>
                  <button className="primary-button" onClick={() => setActivePage('Story Studio')}>
                    <Plus size={18} /> Create a new film
                  </button>
                </div>
                <div className="hero-visual">
                  <div className="film-circle">
                    <Film size={80} strokeWidth={1} />
                  </div>
                  <div className="visual-caption">YOUR NEXT MASTERPIECE</div>
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <FolderOpen size={21} />
                  <span>MY PROJECTS</span>
                  <strong>{projects.length}</strong>
                </div>
                <div className="stat-card">
                  <Video size={21} />
                  <span>FILMS IN PROGRESS</span>
                  <strong>{projects.length}</strong>
                </div>
                <div className="stat-card">
                  <Clock size={21} />
                  <span>STUDIO STATUS</span>
                  <strong className="stat-status">Ready</strong>
                </div>
              </section>

              <section className="section-heading">
                <div>
                  <h2>Recent projects</h2>
                  <p>Your latest cinematic creations.</p>
                </div>
                <button className="text-button" onClick={() => setActivePage('My Projects')}>
                  View all →
                </button>
              </section>

              {projects.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon"><Film size={30} /></div>
                  <h3>Your cinema journey starts here.</h3>
                  <p>You haven't created a film project yet.</p>
                  <button className="secondary-button" onClick={() => setActivePage('Story Studio')}>
                    Create your first story
                  </button>
                </div>
              ) : (
                <div className="project-grid">
                  {projects.slice(-3).reverse().map(project => (
                   <div className="project-card" key={project.id}>
                     <div className="project-thumbnail">
                       <Film size={40} />
                        </div>

                         <h3>{project.name}</h3>
                          <span>{project.status}</span>
                           </div>
                            ))}
                          </div>  
              )}
            </>
          )}

          {activePage === 'My Projects' && (
            <>
              <div className="page-heading">
                <div className="eyebrow">YOUR CREATIVE LIBRARY</div>
                <h1>My Projects</h1>
                <p>All your film ideas and productions in one place.</p>
              </div>

              <div className="create-project-box">
                <h2><Plus size={20} /> Start a new project</h2>
                <input
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="Enter your film title..."
                />
                <button className="primary-button" onClick={createProject}>
                  Create project
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="empty-state">
                  <Film size={35} />
                  <h3>No projects yet</h3>
                  <p>Your created film projects will appear here.</p>
                </div>
              ) : (
                <div className="project-grid">
                  {projects.map(project => (
                    <div className="project-card" key={project.id}>
                      <div className="project-thumbnail"><Film size={35} /></div>
                      <h3>{project.name}</h3>
                      <span>{project.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activePage === 'Story Studio' && (
            <>
              <div className="page-heading">
                <div className="eyebrow">THE BEGINNING OF YOUR FILM</div>
                <h1>Story Studio</h1>
                <p>Every masterpiece begins with a story. Tell us yours.</p>
              </div>

              <div className="story-box">
                <div className="story-box-heading">
                  <div className="story-icon"><Clapperboard size={24} /></div>
                  <div>
                    <h2>Create your film story</h2>
                    <p>Describe the movie you want to create.</p>
                  </div>
                </div>

                <label>YOUR FILM TITLE</label>
                <input
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="Give your film a name..."
                />

                <label>GENRE</label>
                <select value={genre} onChange={e => setGenre(e.target.value)}>
                  {['Action', 'Drama', 'Comedy', 'Romance', 'Thriller', 'Horror', 'Science Fiction', 'Fantasy', 'Adventure', 'Crime', 'Historical', 'Documentary'].map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>

                <label>FILM DURATION</label>
                <select value={filmLength} onChange={e => setFilmLength(e.target.value)}>
                  {['5 minutes', '10 minutes', '15 minutes', '30 minutes', '60 minutes'].map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>

                <label>STORY TONE</label>
                <select value={tone} onChange={e => setTone(e.target.value)}>
                  {['Realistic', 'Emotional', 'Cinematic', 'Dark', 'Inspirational', 'Suspenseful', 'Epic'].map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>

                <label>YOUR STORY IDEA</label>
                <textarea
                  value={story}
                  onChange={e => setStory(e.target.value)}
                  placeholder="Describe your story. Who are the characters? Where does it happen? What is the conflict? How should it end?"
                  rows={9}
                />

                
                <div className="story-footer">
                  <span>{story.length} characters</span>
                  <button
                    className="primary-button"
                    onClick={generateScreenplay}
                    disabled={generating}
                  >
                    <Sparkles size={17} />
                    {generating ? 'Preparing...' : 'Prepare my screenplay'}
                  </button>
                </div>

                {apiError && (
                  <div className="notice" role="alert">
                    <p>{apiError}</p>
                  </div>
                )}
              </div>

              {promptResult && (
                <div className="story-box">
                  <div className="story-box-heading">
                    <div className="story-icon">
                      <Sparkles size={24} />
                    </div>
                    <div>
                      <h2>Your screenplay is ready!</h2>
                      <p>Generated by DAMMY VIBES CINEMA AI using its connected screenplay engine.</p>
                    </div>
                  </div>

                  <pre style={{
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                    maxHeight: '420px',
                    overflowY: 'auto'
                  }}>
                    {promptResult}
                  </pre>
                </div>
              )}
              {promptResult && (
                <div className="story-box">
                  <h2>Next: Build Your Characters</h2>
                  <p>
                    Let Cinema AI identify your characters and develop
                    their personalities, appearance and clothing.
                  </p>

                  <button
                    className="primary-button"
                    onClick={generateCharacters}
                    disabled={charactersLoading}
                  >
                    <Users size={18} />
                    {charactersLoading
                      ? 'Creating characters...'
                      : 'Build My Characters'}
                  </button>

                  {charactersError && (
                    <div className="notice" role="alert">
                      <p>{charactersError}</p>
                    </div>
                  )}
                </div>
              )}
              <div className="notice">
                <Sparkles size={18} />
                <p>
                  <strong>Current stage:</strong> AI screenplay generation is connected and working. Character image generation, cinematic scene generation, voice, sound design and automatic film assembly are the next development stages.
                </p>
              </div>
            </>
            )}
              {promptResult && (
              <div className="story-box">
              <h2>Next: Generate Cinematic Scenes</h2>
               <p>Turn your screenplay into individual cinematic scene prompts.</p>

               <button
                className="primary-button"
                onClick={generateScenes}
      disabled={scenesLoading}
    >
      <Video size={18} />
      {scenesLoading ? 'Generating scenes...' : 'Generate My Scenes'}
    </button>

    {scenesError && (
      <div className="notice" role="alert">
        <p>{scenesError}</p>
      </div>
    )}
  </div>
)}
          {activePage === 'Characters' && (
  <>
    <div className="page-heading">
      <div className="eyebrow">BUILD YOUR CINEMATIC WORLD</div>
      <h1>Characters</h1>
      <p>Meet the heroes, villains and personalities in your stories.</p>
    </div>
    {charactersError && (
      <div className="notice" role="alert">
        <p>{charactersError}</p>
      </div>
    )}

    {characters.length === 0 ? (
      <div className="empty-state">
        <Users size={35} />
        <h3>Your characters will live here.</h3>
        <p>Generate a screenplay first, then build your characters.</p>
        <button
          className="secondary-button"
          onClick={() => setActivePage('Story Studio')}
        >
          Go to Story Studio
        </button>
      </div>
    ) : (
      <div className="project-grid">
        {characters.map((character, index) => (
          <div className="project-card" key={`${character.name}-${index}`}>
            <div
  className="project-thumbnail"
  style={{
    height: "260px",
    overflow: "hidden",
    background: "#101a2d"
  }}
>
  {characterImages[`${character.name}-${index}`] ? (
    <img
      src={characterImages[`${character.name}-${index}`]}
      alt={character.name}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover"
      }}
    />
  ) : (
    <Users size={45} />
  )}
</div>

<button
  className="primary-button"
  onClick={() => generateCharacterImage(character, index)}
  disabled={!!imageLoading[`${character.name}-${index}`]}
>
  <Sparkles size={17} />
  {imageLoading[`${character.name}-${index}`]
    ? "Generating image..."
    : characterImages[`${character.name}-${index}`]
      ? "Regenerate portrait"
      : "Generate character portrait"}
</button>
            <h3>{character.name}</h3>
            <span>{character.role} · {character.age}</span>
            <p><strong>Personality:</strong> {character.personality}</p>
            <p><strong>Motivation:</strong> {character.motivation}</p>
            <p><strong>Background:</strong> {character.background}</p>
            <p><strong>Appearance:</strong> {character.appearance}</p>
            <p><strong>Hair:</strong> {character.hair}</p>
            <p><strong>Wardrobe:</strong> {character.wardrobe}</p>
            <p><strong>Visual identity:</strong> {character.visual_identity}</p>
          </div>
        ))}
      </div>
    )}
  </>
)}
{activePage === 'Scenes' && (
  <>
    <div className="page-heading">
      <div className="eyebrow">CINEMATIC PRODUCTION</div>
      <h1>Film Scenes</h1>
      <p>Your screenplay, divided into cinematic production scenes.</p>
    </div>

    {scenesError && (
      <div className="notice">
        <p>{scenesError}</p>
      </div>
    )}

    {scenes.length === 0 ? (
      <div className="empty-state">
        <Video size={35} />
        <h3>No scenes generated yet.</h3>
        <button
          className="primary-button"
          onClick={() => setActivePage('Story Studio')}
        >
          Return to Story Studio
        </button>
      </div>
    ) : (
      <div className="project-grid">
        {scenes.map((scene, index) => (
          <div className="project-card" key={scene.scene_number || index}>
            {(() => {
  const imageKey = `scene-${scene.scene_number || index}`

  return (
    <>
      <div
        className="project-thumbnail"
        style={{ height: '260px', overflow: 'hidden' }}
      >
        {sceneImages[imageKey] ? (
          <img
            src={sceneImages[imageKey]}
            alt={`Scene ${scene.scene_number}`}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
        ) : (
          <Video size={40} />
        )}
      </div>

      <button
        className="primary-button"
        onClick={() => generateSceneImage(scene, index)}
        disabled={!!sceneImageLoading[imageKey]}
      >
        {sceneImageLoading[imageKey]
          ? 'Generating scene image...'
          : sceneImages[imageKey]
            ? 'Regenerate scene image'
            : 'Generate scene image'}
      </button>
    </>
  )
})()}
            <h3>Scene {scene.scene_number}: {scene.title}</h3>
            <p><strong>Location:</strong> {scene.location}</p>
            <p><strong>Time:</strong> {scene.time}</p>
            <p><strong>Characters:</strong> {scene.characters?.join(', ')}</p>
            <p><strong>Action:</strong> {scene.action}</p>
            <p><strong>Dialogue:</strong> {scene.dialogue}</p>
            <p><strong>Camera:</strong> {scene.camera}</p>
            <p><strong>Lighting:</strong> {scene.lighting}</p>
            <p><strong>Sound:</strong> {scene.sound}</p>
            <h4>Video Generation Prompt</h4>
            <p>{scene.video_prompt}</p>
          </div>
        ))}
      </div>
    )}
  </>
)}
 {activePage === 'Video Studio' && (
  <>
    <style>{`
      @keyframes cinemaMotion {
        0% { transform: scale(1) translate(0, 0); }
        50% { transform: scale(1.16) translate(-2%, -1%); }
        100% { transform: scale(1.08) translate(2%, 1%); }
      }
      .cinema-motion {
        width: 100%;
        height: 100%;
        object-fit: cover;
        animation: cinemaMotion 12s ease-in-out infinite alternate;
      }
      .cinema-screen {
        background: #05070d;
        overflow: hidden;
        border-radius: 14px;
        height: 300px;
      }
    `}</style>

    <div className="page-heading">
      <div className="eyebrow">FILM PRODUCTION</div>
      <h1>Video Studio</h1>
      <p>Turn your saved scene images into cinematic motion previews.</p>
    </div>

    {scenes.length === 0 ? (
      <div className="empty-state">
        <Video size={35} />
        <h3>Generate your scenes first.</h3>
        <button className="primary-button"
          onClick={() => setActivePage('Scenes')}>
          Open Scenes
        </button>
      </div>
    ) : (
      <>
        <div className="cinema-screen">
          {sceneImages[`scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`] ? (
            <img
              key={videoSceneIndex}
              className={videoPlaying ? 'cinema-motion' : ''}
              src={sceneImages[`scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`]}
              alt="Cinematic scene preview"
            />
          ) : (
            <div style={{color:'white',padding:30}}>
              <h3>Scene image not available</h3>
              <p>Generate this scene image in the Scenes page first.</p>
            </div>
          )}
        </div>

        <div className="project-card" style={{marginTop:20}}>
          <h2>
            Scene {scenes[videoSceneIndex]?.scene_number}:
            {' '}{scenes[videoSceneIndex]?.title}
          </h2>

          <p>{scenes[videoSceneIndex]?.video_prompt}</p>
<button
  className="primary-button"
  onClick={generateSceneVideo}
  disabled={videoGenerating}
  style={{ marginTop: 15 }}
>
  {videoGenerating ? 'Generating real video...' : 'Generate Real AI Video'}
</button>

{videoStatus && (
  <p style={{ marginTop: 12 }}>{videoStatus}</p>
)}
{generatedVideos[
  `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
] && (
  <div style={{ marginTop: 20 }}>
    <h3>Generated Scene Video</h3>
    <video
      src={generatedVideos[
  `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
]}
      controls
      playsInline
      style={{
        width: '100%',
        borderRadius: 14,
        background: '#000'
      }}
    />
    <a
      href={generatedVideos[
  `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
]}
      target="_blank"
      rel="noreferrer"
      style={{ display: 'inline-block', marginTop: 12 }}
    >
      Open video
    </a>
  </div>
)}
          <button
            className="primary-button"
            onClick={() =>
              generateSceneDialogue(
                scenes[videoSceneIndex],
                videoSceneIndex
              )
            }
            disabled={!!dialogueLoading[
              `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
            ]}
          >
            {dialogueLoading[
              `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
            ]
              ? 'Generating character voices...'
              : 'Generate Character Dialogue'}
          </button>

          {dialogueError && (
            <div className="notice" role="alert">
              <p>{dialogueError}</p>
            </div>
          )}

          {(dialogueAudio[
            `scene-${scenes[videoSceneIndex]?.scene_number || videoSceneIndex}`
          ] || []).map((line, i) => (
            <div key={i} style={{ marginTop: 15 }}>
              <strong>{line.character}</strong>
              <audio
                controls
                preload="none"
                src={line.audioDataUrl}
                style={{ width: '100%', marginTop: 8 }}
              />
            </div>
          ))}

          <button className="primary-button"
            onClick={() => setVideoPlaying(!videoPlaying)}>
            {videoPlaying ? 'Pause Motion' : 'Play Cinematic Motion'}
          </button>

          <div style={{display:'flex',gap:10,marginTop:15,flexWrap:'wrap'}}>
            <button className="secondary-button"
              disabled={videoSceneIndex === 0}
              onClick={() => {
                setVideoPlaying(false)
                setVideoSceneIndex(i => i - 1)
              }}>
              Previous Scene
            </button>

            <button className="secondary-button"
              disabled={videoSceneIndex >= scenes.length - 1}
              onClick={() => {
                setVideoPlaying(false)
                setVideoSceneIndex(i => i + 1)
              }}>
              Next Scene
            </button>
          </div>

          <p>Scene {videoSceneIndex + 1} of {scenes.length}</p>
          <p>Preview mode — this is not an exported video file yet.</p>
        </div>
      </>
    )}
  </>
)}
          {activePage === 'Settings' && (
            <>
              <div className="page-heading">
                <div className="eyebrow">STUDIO PREFERENCES</div>
                <h1>Settings</h1>
                <p>Manage your cinema workspace.</p>
              </div>
              <div className="settings-card">
                <h3>DAMMY VIBES CINEMA AI</h3>
                <p>Your Imagination. Your Story. Your Cinema.</p>
                <span className="settings-version">Development version 1.0.0</span>
              </div>
            </>
          )}

          <footer className="main-footer">
            <span>DAMMY VIBES CINEMA AI</span>
            <span>YOUR IMAGINATION. YOUR STORY. YOUR CINEMA.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}
