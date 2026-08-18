/**
 * 本文をそのまま表示しつつ、@12:15 の部分だけクリックできるようにする。
 *
 * textarea では実現できない (プレーンテキストしか描画できない) ため、
 * オーバーレイは閲覧モードと編集モードに分かれている。これは閲覧モード側。
 */
import { Component, computed, input, output } from '@angular/core'
import { splitTimestamps } from '@/utils/timestamp'

@Component({
  selector: 'app-timestamp-text',
  templateUrl: './timestamp-text.html',
})
export class TimestampText {
  readonly text = input.required<string>()

  // output() は親へイベントを飛ばす口。Vue の defineEmits にあたる。
  readonly seek = output<number>()

  protected readonly segments = computed(() => splitTimestamps(this.text()))
}
