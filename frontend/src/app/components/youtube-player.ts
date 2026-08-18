/**
 * YouTube IFrame Player API のラッパ。
 * Vue 版の composables/useYouTubePlayer.ts にあたる。
 *
 * なぜ素の <iframe src="...?start=90"> ではだめか:
 * start パラメータは iframe を読み込み直したときにしか効かない。
 * @12:15 をクリックするたびに動画が最初から読み直され、再生が止まってしまう。
 * IFrame Player API を使うと、読み込み済みのプレイヤーに対して
 * seekTo() で頭出しだけを指示できる。
 *
 * Angular では composable にあたるものが無いので、
 * 「プレイヤーの置き場所 (DOM) を持つコンポーネント」にしている。
 * 親は viewChild でこのクラスを掴み、seek() を直接呼ぶ。
 *
 * 出典: https://developers.google.com/youtube/iframe_api_reference
 */
import {
  Component,
  type ElementRef,
  type OnDestroy,
  computed,
  effect,
  input,
  viewChild,
} from '@angular/core'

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
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as typeof YT)

    const tag = document.createElement('script')
    tag.src = API_SRC
    document.body.appendChild(tag)
  })

  return apiPromise
}

@Component({
  selector: 'app-youtube-player',
  templateUrl: './youtube-player.html',
})
export class YoutubePlayer implements OnDestroy {
  /** 表示したい動画 ID。null なら何も表示しない。 */
  readonly videoId = input.required<string | null>()

  /**
   * プレイヤーを差し込む要素。中身は API に置き換えられる。
   * viewChild も signal なので、要素が用意できた時点で下の effect が動き直す。
   */
  private readonly host = viewChild<ElementRef<HTMLElement>>('playerHost')

  private player: YT.Player | null = null
  private currentId: string | null = null
  private ready = false
  /** プレイヤーの準備前に @12:15 が押されたときのために、目的の秒数を覚えておく。 */
  private pendingSeek: number | null = null

  /** URL 未入力のときに灰色の箱を出す。 */
  protected readonly showPlaceholder = computed(() => !this.videoId())

  constructor() {
    effect(() => {
      const id = this.videoId()
      const host = this.host()

      if (!id) {
        this.destroy()
        return
      }
      if (!host) return

      if (!this.player) {
        void this.mount(host.nativeElement, id)
        return
      }
      if (id !== this.currentId) {
        // 既にプレイヤーがあるなら作り直さず、動画だけ差し替える。
        // cue... は「読み込むが再生はしない」、load... は「読み込んで再生する」。
        this.player.cueVideoById(id)
        this.currentId = id
      }
    })
  }

  ngOnDestroy(): void {
    this.destroy()
  }

  /** 指定秒へ頭出しして再生する。親 (CaseOverlay) から呼ばれる。 */
  seek(seconds: number): void {
    if (!this.player || !this.ready) {
      this.pendingSeek = seconds
      return
    }
    // 第 2 引数 true = まだ読み込んでいない範囲でも、そこまで飛ばしてよい。
    this.player.seekTo(seconds, true)
    this.player.playVideo()
  }

  private async mount(host: HTMLElement, id: string): Promise<void> {
    const api = await loadApi()

    // API は指定した要素を <iframe> で「置き換える」ので、
    // 毎回使い捨ての子要素を作ってそれを渡す。
    host.innerHTML = ''
    const target = document.createElement('div')
    target.className = 'h-full w-full'
    host.appendChild(target)

    this.player = new api.Player(target, {
      videoId: id,
      playerVars: { playsinline: 1 },
      events: {
        onReady: () => {
          this.ready = true
          if (this.pendingSeek !== null) {
            this.seek(this.pendingSeek)
            this.pendingSeek = null
          }
        },
      },
    })
    this.currentId = id
  }

  private destroy(): void {
    this.player?.destroy()
    this.player = null
    this.currentId = null
    this.ready = false
  }
}
