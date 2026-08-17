/**
 * YouTube IFrame Player API のラッパ。
 *
 * なぜ素の <iframe src="...?start=90"> ではだめか:
 * start パラメータは iframe を読み込み直したときにしか効かない。
 * @12:15 をクリックするたびに動画が最初から読み直され、再生が止まってしまう。
 * IFrame Player API を使うと、読み込み済みのプレイヤーに対して
 * seekTo() で頭出しだけを指示できる。
 *
 * 出典: https://developers.google.com/youtube/iframe_api_reference
 */
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

/**
 * @types/youtube は YT 名前空間だけを宣言していて、
 * それが window にぶら下がることまでは書いていない。ここで補う。
 * (declare global は、このファイルが module のときだけ書ける)
 */
declare global {
  interface Window {
    YT?: typeof YT
    onYouTubeIframeAPIReady?: () => void
  }
}

const API_SRC = 'https://www.youtube.com/iframe_api'

/**
 * API スクリプトの読み込みは 1 回だけ。
 * Promise を使い回すことで、2 回目以降は即座に解決される。
 */
let apiPromise: Promise<typeof YT> | null = null

function loadApi(): Promise<typeof YT> {
  if (apiPromise) return apiPromise

  apiPromise = new Promise((resolve) => {
    if (window.YT?.Player) {
      resolve(window.YT)
      return
    }

    // API の準備ができると、YouTube 側がこのグローバル関数を呼んでくる。
    // 名前は固定で、こちらから変えられない。
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)

    const tag = document.createElement('script')
    tag.src = API_SRC
    document.body.appendChild(tag)
  })

  return apiPromise
}

/**
 * @param host   プレイヤーを差し込む要素。中身は API に置き換えられる。
 * @param videoId 表示したい動画 ID。null なら何も表示しない。
 */
export function useYouTubePlayer(host: Ref<HTMLElement | null>, videoId: Ref<string | null>) {
  let player: YT.Player | null = null
  let currentId: string | null = null

  const ready = ref(false)
  // プレイヤーの準備前に @12:15 が押されたときのために、目的の秒数を覚えておく。
  let pendingSeek: number | null = null

  function destroy() {
    player?.destroy()
    player = null
    currentId = null
    ready.value = false
  }

  async function mount(id: string) {
    const YTApi = await loadApi()
    if (!host.value) return

    // API は指定した要素を <iframe> で「置き換える」ので、
    // 毎回使い捨ての子要素を作ってそれを渡す。
    host.value.innerHTML = ''
    const target = document.createElement('div')
    target.className = 'h-full w-full'
    host.value.appendChild(target)

    player = new YTApi.Player(target, {
      videoId: id,
      playerVars: { playsinline: 1 },
      events: {
        onReady: () => {
          ready.value = true
          if (pendingSeek !== null) {
            seek(pendingSeek)
            pendingSeek = null
          }
        },
      },
    })
    currentId = id
  }

  watch(
    videoId,
    async (id) => {
      if (!id) {
        destroy()
        return
      }
      if (!player) {
        await mount(id)
        return
      }
      if (id !== currentId) {
        // 既にプレイヤーがあるなら作り直さず、動画だけ差し替える。
        // cue... は「読み込むが再生はしない」、load... は「読み込んで再生する」。
        player.cueVideoById(id)
        currentId = id
      }
    },
    { immediate: true },
  )

  /** 指定秒へ頭出しして再生する。 */
  function seek(seconds: number) {
    if (!player || !ready.value) {
      pendingSeek = seconds
      return
    }
    // 第 2 引数 true = まだ読み込んでいない範囲でも、そこまで飛ばしてよい。
    player.seekTo(seconds, true)
    player.playVideo()
  }

  onBeforeUnmount(destroy)

  return { ready, seek, destroy }
}
