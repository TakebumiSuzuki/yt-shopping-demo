import { Component, inject } from '@angular/core'
import { CircleAlert, CircleCheck, LucideAngularModule, X } from 'lucide-angular'
import { ToastStore } from '@/services/toast-store'

@Component({
  selector: 'app-toast-container',
  imports: [LucideAngularModule],
  templateUrl: './toast-container.html',
})
export class ToastContainer {
  protected readonly toastStore = inject(ToastStore)

  // Vue 版では CheckCircle2 / AlertCircle という名前で読んでいたが、
  // これは古い別名 (deprecated) で、絵柄は CircleCheck / CircleAlert と同じもの。
  protected readonly CircleCheck = CircleCheck
  protected readonly CircleAlert = CircleAlert
  protected readonly X = X
}
