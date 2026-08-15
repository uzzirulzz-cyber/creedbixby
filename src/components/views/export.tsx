'use client'
import { useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Download, FileJson, FileSpreadsheet } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export function ExportView() {
  const [entity, setEntity] = useState('leads')
  const [format, setFormat] = useState('csv')
  const [exporting, setExporting] = useState(false)
  const { toast } = useToast()

  const submit = async () => {
    setExporting(true)
    try {
      const res = await api<{ csv?: string; rows?: unknown[]; count: number; entity: string; headers?: string[] }>('/api/export', {
        method: 'POST',
        body: JSON.stringify({ entity, format }),
      })
      if (format === 'csv' && res.csv) {
        const blob = new Blob([res.csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = `creed-${entity}-${Date.now()}.csv`; a.click()
        URL.revokeObjectURL(url)
      } else if (res.rows) {
        const blob = new Blob([JSON.stringify(res.rows, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = `creed-${entity}-${Date.now()}.json`; a.click()
        URL.revokeObjectURL(url)
      }
      toast({ title: `Exported ${res.count} ${entity}` })
    } catch (e) {
      toast({ title: 'Export failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally { setExporting(false) }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Export data</h1>
        <p className="text-sm text-muted-foreground">Download your CRM data as CSV or JSON</p>
      </div>

      <Card className="p-5 space-y-4 max-w-lg">
        <div>
          <Label>Entity</Label>
          <Select value={entity} onValueChange={setEntity}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="leads">Leads</SelectItem>
              <SelectItem value="contacts">Contacts</SelectItem>
              <SelectItem value="companies">Companies</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Format</Label>
          <Select value={format} onValueChange={setFormat}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV (Excel-compatible)</SelectItem>
              <SelectItem value="json">JSON (raw)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={submit} disabled={exporting} className="gap-1.5">
          {format === 'csv' ? <FileSpreadsheet className="h-4 w-4" /> : <FileJson className="h-4 w-4" />}
          {exporting ? 'Exporting...' : `Export ${entity} as ${format.toUpperCase()}`}
        </Button>
      </Card>
    </div>
  )
}
