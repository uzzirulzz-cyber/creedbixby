'use client'
import { useState } from 'react'
import { api } from '@/lib/api-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Upload, FileUp, CheckCircle2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export function ImportView() {
  const [entity, setEntity] = useState('leads')
  const [csvText, setCsvText] = useState('')
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<{ inserted: number; total: number } | null>(null)
  const { toast } = useToast()

  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => setCsvText(String(reader.result ?? ''))
    reader.readAsText(file)
  }

  const parseCsv = (csv: string): Record<string, unknown>[] => {
    const lines = csv.trim().split('\n')
    if (lines.length < 2) return []
    const headers = lines[0].split(',').map((h) => h.trim())
    return lines.slice(1).map((line) => {
      const values: string[] = []
      let cur = '', inQ = false
      for (let i = 0; i < line.length; i++) {
        const c = line[i]
        if (c === '"') { inQ = !inQ; continue }
        if (c === ',' && !inQ) { values.push(cur); cur = ''; continue }
        cur += c
      }
      values.push(cur)
      const row: Record<string, unknown> = {}
      headers.forEach((h, i) => { row[h] = values[i]?.trim() ?? '' })
      return row
    })
  }

  const submit = async () => {
    if (!csvText) { toast({ title: 'Paste CSV or upload a file', variant: 'destructive' }); return }
    setImporting(true); setResult(null)
    try {
      const rows = parseCsv(csvText)
      const res = await api<{ inserted: number; total: number }>('/api/export/import', {
        method: 'POST',
        body: JSON.stringify({ entity, rows }),
      })
      setResult(res)
      toast({ title: `Imported ${res.inserted} of ${res.total} rows` })
    } catch (e) {
      toast({ title: 'Import failed', description: e instanceof Error ? e.message : '', variant: 'destructive' })
    } finally { setImporting(false) }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import data</h1>
        <p className="text-sm text-muted-foreground">Bulk-import leads, contacts, or companies from CSV</p>
      </div>

      <Card className="p-5 space-y-4">
        <div>
          <Label>Entity</Label>
          <Select value={entity} onValueChange={setEntity}>
            <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="leads">Leads</SelectItem>
              <SelectItem value="contacts">Contacts</SelectItem>
              <SelectItem value="companies">Companies</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Upload CSV file</Label>
          <label className="block border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-muted/40 transition-colors">
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <FileUp className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <div className="text-sm font-medium">Click to upload or drag a CSV file</div>
            <div className="text-xs text-muted-foreground mt-1">Max 500 rows</div>
          </label>
        </div>

        <div>
          <Label>Or paste CSV directly</Label>
          <Textarea rows={8} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="name,email,phone,company,value&#10;Acme Corp,john@acme.com,+1 555 0100,Acme,50000" className="font-mono text-xs" />
        </div>

        <div className="flex justify-end">
          <Button onClick={submit} disabled={importing || !csvText} className="gap-1.5">
            <Upload className="h-4 w-4" /> {importing ? 'Importing...' : `Import ${entity}`}
          </Button>
        </div>

        {result && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <div className="text-sm">Imported <strong>{result.inserted}</strong> of <strong>{result.total}</strong> rows successfully.</div>
          </div>
        )}
      </Card>

      <Card className="p-4 text-xs text-muted-foreground">
        <div className="font-medium text-foreground mb-1">Expected columns</div>
        {entity === 'leads' && <div>name, email, phone, company, value, currency, stage, source</div>}
        {entity === 'contacts' && <div>firstName, lastName, email, phone, title, source</div>}
        {entity === 'companies' && <div>name, website, industry, size, city, country</div>}
      </Card>
    </div>
  )
}
