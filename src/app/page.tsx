'use client'

import { useEffect, useRef, useState } from 'react'

/* =====================
   TYPE
===================== */
type Anime = {
  mal_id: number
  title: string
  images: { jpg: { image_url: string } }
  score: number
  episodes: number
  genres: { name: string }[]
}

type ImageResult = {
  anilist: number
  episode: number
  similarity: number
  cover?: string
  image: string
  video: string
  title?: {
    romaji?: string
    english?: string
    native?: string
  }
  source: 'trace' | 'fallback'
}

/* =====================
   CONSTANT
===================== */
const GENRES = [
  { id: 1, name: 'Action' },
  { id: 2, name: 'Adventure' },
  { id: 4, name: 'Comedy' },
  { id: 8, name: 'Drama' },
  { id: 10, name: 'Fantasy' },
  { id: 14, name: 'Horror' },
  { id: 22, name: 'Romance' },
]

/* =====================
   PAGE
===================== */
export default function AnimeHub() {
  const [tab, setTab] = useState<'filter' | 'image'>('filter')

  return (
    <main className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">
        Anime Finder Hub 🎌
      </h1>

      {/* TAB */}
      <div className="flex gap-4 mb-8">
        <button
          onClick={() => setTab('filter')}
          className={`px-4 py-2 rounded ${
            tab === 'filter'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200'
          }`}
        >
          🔍 Filter Anime
        </button>

        <button
          onClick={() => setTab('image')}
          className={`px-4 py-2 rounded ${
            tab === 'image'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200'
          }`}
        >
          🖼️ Cari dari Gambar
        </button>
      </div>

      {tab === 'filter' ? <AnimeFilter /> : <ImageSearch />}
    </main>
  )
}

/* =====================
   FILTER + INFINITE SCROLL
===================== */
function AnimeFilter() {
  const [anime, setAnime] = useState<Anime[]>([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  const [keyword, setKeyword] = useState('')
  const [genre, setGenre] = useState('')
  const [rating, setRating] = useState(0)
  const [episodes, setEpisodes] = useState('')
  const [page, setPage] = useState(1)

  const limit = 12
  const observerRef = useRef<HTMLDivElement | null>(null)

  const fetchAnime = async (reset = false) => {
    if (loading) return
    setLoading(true)

    const params = new URLSearchParams()
    if (keyword) params.append('q', keyword)
    if (genre) params.append('genres', genre)
    if (rating) params.append('min_score', rating.toString())
    if (episodes) params.append('max_episodes', episodes)

    params.append('limit', limit.toString())
    params.append('page', reset ? '1' : page.toString())
    params.append('order_by', 'score')
    params.append('sort', 'desc')

    const res = await fetch(
      `https://api.jikan.moe/v4/anime?${params}`
    )
    const data = await res.json()

    const newData = data.data || []
    setAnime((prev) =>
      reset ? newData : [...prev, ...newData]
    )
    setHasMore(newData.length === limit)
    setLoading(false)
  }

  useEffect(() => {
    if (!observerRef.current) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage((p) => p + 1)
        }
      }
    )
    observer.observe(observerRef.current)
    return () => observer.disconnect()
  }, [hasMore, loading])

  useEffect(() => {
    if (page > 1) fetchAnime()
  }, [page])

  const applyFilter = () => {
    setPage(1)
    setHasMore(true)
    fetchAnime(true)
  }

  return (
    <>
      {/* FILTER FORM */}
      <div className="grid md:grid-cols-4 gap-4 bg-gray-100 p-4 rounded">
        <input
          placeholder="Judul anime..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="p-2 border rounded"
        />

        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="p-2 border rounded"
        >
          <option value="">Semua Genre</option>
          {GENRES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="p-2 border rounded"
        >
          <option value={0}>Semua Rating</option>
          <option value={7}>≥ 7</option>
          <option value={8}>≥ 8</option>
          <option value={9}>≥ 9</option>
        </select>

        <select
          value={episodes}
          onChange={(e) => setEpisodes(e.target.value)}
          className="p-2 border rounded"
        >
          <option value="">Semua Episode</option>
          <option value="12">≤ 12</option>
          <option value="24">≤ 24</option>
          <option value="50">≤ 50</option>
        </select>

        <button
          onClick={applyFilter}
          className="md:col-span-4 bg-blue-600 text-white py-2 rounded"
        >
          Terapkan Filter
        </button>
      </div>

      {/* RESULT */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-8">
        {anime.map((a) => (
          <div key={a.mal_id} className="bg-white rounded shadow">
            <img src={a.images.jpg.image_url} />
            <div className="p-3">
              <h2 className="font-semibold text-sm line-clamp-2">
                {a.title}
              </h2>
              <p>⭐ {a.score ?? '-'}</p>
              <p>Episode: {a.episodes ?? '-'}</p>
            </div>
          </div>
        ))}
      </div>

      {loading && <p className="text-center my-6">Loading...</p>}
      <div ref={observerRef} className="h-10" />
    </>
  )
}

/* =====================
   IMAGE SEARCH
===================== */
function ImageSearch() {
  const [file, setFile] = useState<File | null>(null)
  const [results, setResults] = useState<ImageResult[]>([])
  const [loading, setLoading] = useState(false)
  const query = `
              query ($id: Int) {
                Media(id: $id, type: ANIME) {
                  title {
                    romaji
                    english
                    native
                  }
                  coverImage {
                    large
                  }
                }
              }
              `

      async function getAnimeTitle(anilistId: number) {
      const res = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          variables: { id: anilistId },
        }),
      })

      const json = await res.json()
      return json.data.Media
    }

  const SIMILARITY_THRESHOLD = 0.9

  const searchImage = async () => {
  if (!file) return alert('Upload gambar dulu')

  setLoading(true)
  setResults([])

  const fd = new FormData()
  fd.append('image', file)

  const res = await fetch('https://api.trace.moe/search', {
    method: 'POST',
    body: fd,
  })

  const data = await res.json()

  // ambil hasil terbaik (index 0)
  const bestResult = data.result?.[0]

  if (!bestResult) {
    setLoading(false)
    return
  }

  // JIKA SIMILARITY TINGGI
  if (bestResult.similarity >= SIMILARITY_THRESHOLD) {
    const media = await getAnimeTitle(bestResult.anilist)

    setResults([
      {
        ...bestResult,
        title: media.title,
        cover: media.coverImage.large,
        source: 'trace',
      },
    ])
  } 
  // JIKA SIMILARITY RENDAH → FALLBACK
  else {
    setResults([
      {
        ...bestResult,
        source: 'fallback',
        similarity: bestResult.similarity,
      },
    ])
  }

  setLoading(false)
}



  return (
    <>
      <div className="bg-gray-100 p-4 rounded">
        <input
          type="file"
          accept="image/*"
          onChange={(e) =>
            setFile(e.target.files?.[0] || null)
          }
        />
        <button
          onClick={searchImage}
          className="ml-3 bg-blue-600 text-white px-4 py-2 rounded"
        >
          Cari Anime
        </button>
      </div>

      {loading && <p className="mt-6">Searching...</p>}

      <div className="grid md:grid-cols-2 gap-6 mt-6">
        {results.map((r, i) => (
  <div key={i} className="bg-white rounded shadow p-4">

    {/* HASIL VALID */}
    {r.source === 'trace' && (
      <>
        <img
  src={r.cover || '/no-image.png'}
  className="w-32 mb-2 rounded"
  alt="Anime cover"
/>

        <h2 className="font-bold">
          {r.title?.english ||
           r.title?.romaji ||
           r.title?.native}
        </h2>

        <p>Episode: {r.episode}</p>
        <p>
          Similarity: {(r.similarity * 100).toFixed(2)}%
        </p>

        <a
          href={r.video}
          target="_blank"
          className="text-blue-600 underline text-sm"
        >
          Video Preview
        </a>
      </>
    )}

    {/* FALLBACK */}
    {r.source === 'fallback' && (
      <>
        <p className="text-red-600 font-semibold">
          Similarity rendah ({(r.similarity * 100).toFixed(2)}%)
        </p>

        <p className="text-sm mb-3">
          Hasil kurang akurat, coba engine lain:
        </p>

        <div className="flex gap-3 flex-wrap">
          <a
            href="https://saucenao.com"
            target="_blank"
            className="bg-gray-200 px-3 py-1 rounded text-sm"
          >
            SauceNAO
          </a>

          <a
            href="https://ascii2d.net"
            target="_blank"
            className="bg-gray-200 px-3 py-1 rounded text-sm"
          >
            Ascii2D
          </a>

          <a
            href="https://lens.google.com/upload"
            target="_blank"
            className="bg-gray-200 px-3 py-1 rounded text-sm"
          >
            Google Lens
          </a>
        </div>
      </>
    )}
  </div>
))}

        
      </div>
    </>
  )
}
