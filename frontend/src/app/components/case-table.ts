import { Component, input, output } from '@angular/core'
import type { Case } from '@/types'
import { CaseRow } from '@/components/case-row'

@Component({
  selector: 'app-case-table',
  imports: [CaseRow],
  templateUrl: './case-table.html',
})
export class CaseTable {
  readonly cases = input.required<Case[]>()
  readonly open = output<Case>()
}
