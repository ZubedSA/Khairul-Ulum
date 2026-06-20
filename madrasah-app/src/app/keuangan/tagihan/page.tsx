'use client'

import { useState, useMemo } from 'react'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Receipt, Check, Search, Download, Loader2, Printer, MessageCircle } from 'lucide-react'
import { useBills } from '@/hooks/use-bills'
import { useSettings } from '@/hooks/use-settings'
import { useToast } from '@/hooks/use-toast'

const months = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' },
]

export default function TagihanPage() {
    const [classFilter, setClassFilter] = useState<string>('all')
    const [monthFilter, setMonthFilter] = useState<string>('1')
    const [yearFilter, setYearFilter] = useState<string>('2026')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
    const [selectedBillId, setSelectedBillId] = useState<string | null>(null)
    const [paymentAmount, setPaymentAmount] = useState('')
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'qris'>('cash')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isSuccessDialogOpen, setIsSuccessDialogOpen] = useState(false)

    // Generate Tagihan state
    const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false)
    const [genClassId, setGenClassId] = useState<string>('all')
    const [genCategoryId, setGenCategoryId] = useState<string>('')
    const [genMonth, setGenMonth] = useState<string>('1')
    const [genYear, setGenYear] = useState<string>('2026')
    const [genAmount, setGenAmount] = useState<string>('500000')
    const [genDueDate, setGenDueDate] = useState<string>('2026-01-10')
    const [isGenerating, setIsGenerating] = useState(false)

    const { toast } = useToast()

    const filters = useMemo(() => ({
        classId: classFilter,
        month: parseInt(monthFilter),
        year: parseInt(yearFilter),
        status: statusFilter as 'unpaid' | 'paid' | 'partial' | 'all',
        search: searchQuery
    }), [classFilter, monthFilter, yearFilter, statusFilter, searchQuery])

    const { bills, classes, categories, loading, createPayment, generateBills } = useBills(filters)
    const { settings } = useSettings()

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount)
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid':
                return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Lunas</Badge>
            case 'partial':
                return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Sebagian</Badge>
            case 'unpaid':
                return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Belum Bayar</Badge>
            default:
                return <Badge variant="secondary">{status}</Badge>
        }
    }

    const selectedBill = bills.find(b => b.id === selectedBillId)

    const handlePayment = (billId: string) => {
        const bill = bills.find(b => b.id === billId)
        setSelectedBillId(billId)
        setPaymentAmount(bill?.amount.toString() || '')
        setIsPaymentDialogOpen(true)
    }

    const handleSubmitPayment = async () => {
        if (!selectedBillId || !paymentAmount) return

        setIsSubmitting(true)
        const success = await createPayment(selectedBillId, parseInt(paymentAmount), paymentMethod)
        setIsSubmitting(false)

        if (success) {
            toast({
                title: "Pembayaran Berhasil",
                description: `Pembayaran sebesar ${formatRupiah(parseInt(paymentAmount))} telah dicatat.`,
            })
            setIsPaymentDialogOpen(false)
            // Buka popup sukses, biarkan selectedBillId tetap ada untuk direferensikan
            setIsSuccessDialogOpen(true)
        } else {
            toast({
                title: "Pembayaran Gagal",
                description: "Terjadi kesalahan saat menyimpan pembayaran.",
                variant: "destructive"
            })
        }
    }

    const handleGenerateSubmit = async () => {
        if (!genCategoryId || !genAmount || !genDueDate) {
            toast({ title: "Validasi Gagal", description: "Lengkapi semua form (Kategori, Nominal, Jatuh Tempo)", variant: "destructive" })
            return
        }

        setIsGenerating(true)
        const result = await generateBills({
            categoryId: genCategoryId,
            month: parseInt(genMonth),
            year: parseInt(genYear),
            amount: parseInt(genAmount),
            dueDate: genDueDate,
            classId: genClassId
        })
        setIsGenerating(false)

        if (result.success) {
            toast({
                title: "Generate Berhasil",
                description: `${result.count} tagihan baru telah dibuat.`,
            })
            setIsGenerateDialogOpen(false)
        } else {
            toast({
                title: "Generate Gagal",
                description: "Terjadi kesalahan saat membuat tagihan.",
                variant: "destructive"
            })
        }
    }

    const stats = {
        total: bills.length,
        paid: bills.filter(b => b.status === 'paid').length,
        unpaid: bills.filter(b => b.status === 'unpaid').length,
        partial: bills.filter(b => b.status === 'partial').length,
        totalAmount: bills.reduce((sum, b) => sum + b.amount, 0),
        paidAmount: bills.filter(b => b.status === 'paid').reduce((sum, b) => sum + b.amount, 0),
    }

    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    return (
        <>
        <div className="print:hidden">
        <DashboardLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Tagihan Santri</h1>
                        <p className="text-gray-500">Kelola tagihan pembayaran santri per kelas</p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline">
                            <Download className="w-4 h-4 mr-2" />
                            Export
                        </Button>
                        <Button 
                            className="bg-emerald-500 hover:bg-emerald-600"
                            onClick={() => setIsGenerateDialogOpen(true)}
                        >
                            <Receipt className="w-4 h-4 mr-2" />
                            Generate Tagihan
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Total Tagihan</p>
                            {loading ? (
                                <div className="h-8 w-32 bg-gray-200 rounded animate-pulse mt-1" />
                            ) : (
                                <p className="text-2xl font-bold text-gray-900">{formatRupiah(stats.totalAmount)}</p>
                            )}
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Sudah Terbayar</p>
                            {loading ? (
                                <div className="h-8 w-32 bg-gray-200 rounded animate-pulse mt-1" />
                            ) : (
                                <p className="text-2xl font-bold text-green-600">{formatRupiah(stats.paidAmount)}</p>
                            )}
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Lunas</p>
                            {loading ? (
                                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-1" />
                            ) : (
                                <p className="text-2xl font-bold text-green-600">{stats.paid} siswa</p>
                            )}
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-4">
                            <p className="text-sm text-gray-500">Belum Bayar</p>
                            {loading ? (
                                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse mt-1" />
                            ) : (
                                <p className="text-2xl font-bold text-red-600">{stats.unpaid} siswa</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card className="border-0 shadow-sm">
                    <CardContent className="p-4">
                        <div className="flex flex-wrap gap-4">
                            <div className="relative flex-1 min-w-[200px]">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <Input
                                    placeholder="Cari nama atau NIS..."
                                    className="pl-10"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <Select value={monthFilter} onValueChange={setMonthFilter}>
                                <SelectTrigger className="w-36">
                                    <SelectValue placeholder="Bulan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {months.map((month) => (
                                        <SelectItem key={month.value} value={month.value.toString()}>
                                            {month.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={yearFilter} onValueChange={setYearFilter}>
                                <SelectTrigger className="w-28">
                                    <SelectValue placeholder="Tahun" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="2026">2026</SelectItem>
                                    <SelectItem value="2025">2025</SelectItem>
                                    <SelectItem value="2024">2024</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={classFilter} onValueChange={setClassFilter}>
                                <SelectTrigger className="w-32">
                                    <SelectValue placeholder="Kelas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Kelas</SelectItem>
                                    {classes.map((cls) => (
                                        <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-36">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Status</SelectItem>
                                    <SelectItem value="paid">Lunas</SelectItem>
                                    <SelectItem value="partial">Sebagian</SelectItem>
                                    <SelectItem value="unpaid">Belum Bayar</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Bills Table */}
                <Card className="border-0 shadow-sm">
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="p-8 flex items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-emerald-500 mr-2" />
                                <span className="text-gray-500">Memuat data...</span>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-50 hover:bg-gray-50">
                                        <TableHead className="font-semibold">NIS</TableHead>
                                        <TableHead className="font-semibold">Nama Siswa</TableHead>
                                        <TableHead className="font-semibold">Kelas</TableHead>
                                        <TableHead className="font-semibold">Kategori</TableHead>
                                        <TableHead className="font-semibold">Jumlah</TableHead>
                                        <TableHead className="font-semibold">Status</TableHead>
                                        <TableHead className="font-semibold">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {bills.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                                                Tidak ada tagihan ditemukan
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        bills.map((bill) => (
                                            <TableRow key={bill.id} className="hover:bg-gray-50">
                                                <TableCell className="font-mono text-gray-600">{bill.student?.nis || '-'}</TableCell>
                                                <TableCell className="font-medium text-gray-900">{bill.student?.name || '-'}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">{bill.class?.name || '-'}</Badge>
                                                </TableCell>
                                                <TableCell className="text-gray-600">{bill.category?.name || '-'}</TableCell>
                                                <TableCell className="font-semibold text-gray-900">{formatRupiah(bill.amount)}</TableCell>
                                                <TableCell>{getStatusBadge(bill.status)}</TableCell>
                                                <TableCell>
                                                    {bill.status !== 'paid' ? (
                                                        <Button
                                                            size="sm"
                                                            className="bg-emerald-500 hover:bg-emerald-600"
                                                            onClick={() => handlePayment(bill.id)}
                                                        >
                                                            <Check className="w-4 h-4 mr-1" />
                                                            Bayar
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="border-emerald-500 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                                                            onClick={() => window.open(`/keuangan/tagihan/cetak/${bill.id}`, '_blank')}
                                                        >
                                                            <Printer className="w-4 h-4 mr-1" />
                                                            Cetak
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                {/* Payment Dialog */}
                <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Input Pembayaran</DialogTitle>
                            <DialogDescription>
                                Catat pembayaran untuk {selectedBill?.student?.name}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="p-4 rounded-xl bg-gray-50 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Siswa:</span>
                                    <span className="font-medium">{selectedBill?.student?.name}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Kelas:</span>
                                    <span className="font-medium">{selectedBill?.class?.name}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Kategori:</span>
                                    <span className="font-medium">{selectedBill?.category?.name}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">Tagihan:</span>
                                    <span className="font-bold text-emerald-600">{formatRupiah(selectedBill?.amount || 0)}</span>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="amount">Jumlah Bayar</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    placeholder="Masukkan jumlah"
                                    value={paymentAmount}
                                    onChange={(e) => setPaymentAmount(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="method">Metode Pembayaran</Label>
                                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as typeof paymentMethod)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih metode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Tunai</SelectItem>
                                        <SelectItem value="transfer">Transfer Bank</SelectItem>
                                        <SelectItem value="qris">QRIS</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>Batal</Button>
                            <Button
                                className="bg-emerald-500 hover:bg-emerald-600"
                                onClick={handleSubmitPayment}
                                disabled={isSubmitting}
                            >
                                {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Simpan Pembayaran
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Success Dialog */}
                <Dialog open={isSuccessDialogOpen} onOpenChange={(open) => {
                    setIsSuccessDialogOpen(open)
                    if (!open) setSelectedBillId(null)
                }}>
                    <DialogContent className="sm:max-w-md text-center border-0 overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500"></div>
                        <DialogHeader>
                            <DialogTitle className="text-center flex flex-col items-center gap-4 pt-4">
                                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center ring-4 ring-emerald-50">
                                    <Check className="w-8 h-8 text-emerald-600" strokeWidth={3} />
                                </div>
                                <span className="text-xl font-bold text-gray-900">Pembayaran Berhasil!</span>
                            </DialogTitle>
                            <DialogDescription className="text-center text-gray-500 mt-2">
                                Tagihan <span className="font-semibold text-gray-700">{selectedBill?.category?.name}</span> untuk <span className="font-semibold text-gray-700">{selectedBill?.student?.name}</span> telah dilunasi.
                            </DialogDescription>
                        </DialogHeader>
                        
                        <div className="flex flex-col gap-3 py-6 px-2">
                            <Button 
                                variant="outline" 
                                className="w-full flex items-center justify-start h-12 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                                onClick={() => {
                                    window.print();
                                    toast({ title: "Mencetak Kwitansi", description: "Membuka dialog print browser..." });
                                }}
                            >
                                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center mr-3">
                                    <Printer className="w-4 h-4 text-gray-600" />
                                </div>
                                <div className="flex flex-col items-start">
                                    <span className="font-semibold text-sm">Cetak Kwitansi</span>
                                    <span className="text-xs text-gray-500">Print fisik untuk arsip</span>
                                </div>
                            </Button>
                            
                            <Button 
                                variant="outline" 
                                className="w-full flex items-center justify-start h-12 text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                                onClick={async () => {
                                    const element = document.getElementById('receipt-print-layout');
                                    if (element) {
                                        toast({ title: "Menyiapkan PDF", description: "Sedang mengunduh berkas kwitansi..." });
                                        
                                        // Clone the element
                                        const clone = element.cloneNode(true) as HTMLElement;
                                        // Remove hidden classes and set styling for PDF layout
                                        clone.classList.remove('hidden', 'print:block');
                                        clone.style.display = 'block';
                                        clone.style.width = '800px';
                                        clone.style.backgroundColor = 'white';
                                        // We do NOT append this clone to the document body. 
                                        // html2pdf.js will automatically handle unattached elements safely in an off-screen container.

                                        try {
                                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                            const html2pdf = (await import('html2pdf.js' as any)).default;
                                            const opt = {
                                                margin: 15,
                                                filename: `Kwitansi_${selectedBill?.student?.name.replace(/\s+/g, '_')}_${selectedBill?.id?.split('-')[0].toUpperCase()}.pdf`,
                                                image: { type: 'jpeg', quality: 0.98 },
                                                html2canvas: { scale: 2, logging: false, useCORS: true }, 
                                                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                                            };
                                            await html2pdf().set(opt).from(clone).save();
                                            toast({ title: "Berhasil Unduh", description: "Kwitansi PDF berhasil disimpan." });
                                        } catch (error) {
                                            console.error('PDF Generation error:', error);
                                            toast({ title: "Gagal Unduh", description: "Terjadi kesalahan saat membuat berkas PDF.", variant: "destructive" });
                                        } finally {
                                            // No DOM cleanup needed for unattached elements
                                        }
                                    } else {
                                        toast({ title: "Kesalahan", description: "Layout kwitansi tidak ditemukan.", variant: "destructive" });
                                    }
                                }}
                            >
                                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center mr-3">
                                    <Download className="w-4 h-4 text-gray-600" />
                                </div>
                                <div className="flex flex-col items-start">
                                    <span className="font-semibold text-sm">Download PDF</span>
                                    <span className="text-xs text-gray-500">Simpan kwitansi digital</span>
                                </div>
                            </Button>
                            
                            <Button 
                                className="w-full flex items-center justify-start h-12 bg-[#25D366] hover:bg-[#1ebd5c] text-white shadow-sm border-0"
                                onClick={() => {
                                    const phone = selectedBill?.student?.parent_phone || selectedBill?.student?.phone || '';
                                    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
                                    const monthName = monthNames[(selectedBill?.month || 1) - 1];
                                    const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
                                    
                                    let message = settings?.receipt_wa?.wa_template || "Pembayaran {kategori} bulan {bulan} {tahun} ananda {nama} sebesar {nominal} telah lunas.";
                                    message = message.replace(/{nama}/g, selectedBill?.student?.name || '');
                                    message = message.replace(/{kategori}/g, selectedBill?.category?.name || '');
                                    message = message.replace(/{nominal}/g, formatRupiah(selectedBill?.amount || 0));
                                    message = message.replace(/{bulan}/g, monthName);
                                    message = message.replace(/{tahun}/g, (selectedBill?.year || new Date().getFullYear()).toString());
                                    
                                    let waUrl = '';
                                    if (phone) {
                                        let formattedPhone = phone;
                                        if (phone.startsWith('0')) formattedPhone = '62' + phone.substring(1);
                                        waUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
                                    } else {
                                        // Fallback if no phone number
                                        waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
                                        toast({ title: "Nomor Kosong", description: "Siswa tidak memiliki nomor HP. Silakan pilih kontak secara manual di WhatsApp." });
                                    }
                                    window.open(waUrl, '_blank');
                                }}
                            >
                                <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center mr-3">
                                    <MessageCircle className="w-4 h-4 text-white" />
                                </div>
                                <div className="flex flex-col items-start">
                                    <span className="font-semibold text-sm">Konfirmasi WhatsApp</span>
                                    <span className="text-xs text-white/80">Kirim notifikasi ke wali santri</span>
                                </div>
                            </Button>
                        </div>
                        <DialogFooter className="sm:justify-center border-t pt-4">
                            <Button variant="ghost" className="w-full text-gray-500 hover:text-gray-700" onClick={() => {
                                setIsSuccessDialogOpen(false)
                                setSelectedBillId(null)
                            }}>
                                Tutup & Kembali
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Generate Dialog */}
                <Dialog open={isGenerateDialogOpen} onOpenChange={setIsGenerateDialogOpen}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Generate Tagihan Massal</DialogTitle>
                            <DialogDescription>
                                Buat tagihan baru untuk satu kelas atau semua siswa aktif. Sistem otomatis mencegah tagihan ganda untuk bulan yang sama.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Kelas</Label>
                                <Select value={genClassId} onValueChange={setGenClassId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih Kelas" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Kelas</SelectItem>
                                        {classes.map((cls) => (
                                            <SelectItem key={cls.id} value={cls.id}>{cls.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Kategori Tagihan</Label>
                                <Select value={genCategoryId} onValueChange={setGenCategoryId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih Kategori" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Bulan</Label>
                                    <Select value={genMonth} onValueChange={setGenMonth}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {months.map(m => (
                                                <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Tahun</Label>
                                    <Select value={genYear} onValueChange={setGenYear}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="2026">2026</SelectItem>
                                            <SelectItem value="2025">2025</SelectItem>
                                            <SelectItem value="2024">2024</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Nominal Tagihan (Rp)</Label>
                                <Input 
                                    type="number" 
                                    value={genAmount} 
                                    onChange={(e) => setGenAmount(e.target.value)} 
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Tanggal Jatuh Tempo</Label>
                                <Input 
                                    type="date" 
                                    value={genDueDate} 
                                    onChange={(e) => setGenDueDate(e.target.value)} 
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsGenerateDialogOpen(false)}>Batal</Button>
                            <Button
                                className="bg-emerald-500 hover:bg-emerald-600"
                                onClick={handleGenerateSubmit}
                                disabled={isGenerating}
                            >
                                {isGenerating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Generate Sekarang
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </DashboardLayout>
        </div>

        {/* Printable Receipt Layout */}
        <div id="receipt-print-layout" className="hidden print:block w-full bg-white text-black p-8 absolute top-0 left-0 min-h-screen">
            {/* Letterhead (Kop Surat) */}
            <div className="text-center mb-6 pb-4 border-b-4 border-double border-black">
                <h1 className="text-3xl font-extrabold uppercase tracking-wider text-gray-900">{settings?.madrasah?.name || 'MADRASAH KHAIRUL ULUM'}</h1>
                <p className="text-sm font-medium mt-1 text-gray-700">{settings?.madrasah?.address}</p>
                <p className="text-xs text-gray-500 mt-0.5">Telp: {settings?.madrasah?.phone} | Email: {settings?.madrasah?.email}</p>
            </div>
            
            {/* Document Title */}
            <div className="text-center mb-10">
                <h2 className="text-2xl font-bold tracking-widest text-gray-800 uppercase">Kwitansi Pembayaran</h2>
                <div className="h-0.5 w-48 bg-gray-800 mx-auto my-1.5"></div>
                <p className="text-sm font-mono text-gray-600">No: {selectedBill?.id?.split('-')[0].toUpperCase() || 'INV-000'}</p>
            </div>
            
            {/* Receipt Details Box */}
            <div className="mb-12 max-w-3xl mx-auto bg-gray-50/50 p-8 rounded-2xl border border-gray-100">
                <table className="w-full text-left border-separate border-spacing-y-5 text-base">
                    <tbody>
                        <tr>
                            <td className="w-48 font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Telah Terima Dari</td>
                            <td className="w-4 text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 font-bold text-gray-900 text-lg">{selectedBill?.student?.name}</td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">NIS / Kelas</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 font-semibold text-gray-800">
                                {selectedBill?.student?.nis || '-'} / Kelas {selectedBill?.class?.name || '-'}
                            </td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Untuk Pembayaran</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 text-gray-800">
                                {selectedBill?.category?.name} Bulan {monthNames[(selectedBill?.month || 1) - 1]} {selectedBill?.year}
                            </td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Jumlah Nominal</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle pt-1">
                                <span className="bg-emerald-50 text-emerald-800 px-5 py-2.5 font-mono font-bold rounded-lg border border-emerald-200 inline-block text-xl">
                                    {formatRupiah(selectedBill?.amount || 0)}
                                </span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            {/* Footer Signatures */}
            <div className="flex justify-between items-start mt-16 max-w-3xl mx-auto">
                <div className="text-xs text-gray-500 max-w-sm border border-gray-200 p-4 rounded-xl bg-gray-50/70 leading-relaxed">
                    <span className="font-bold text-gray-700 block mb-1">PENTING:</span>
                    {settings?.receipt_wa?.receipt_footer_text || 'Kwitansi ini adalah bukti pembayaran yang sah. Harap disimpan dengan baik.'}
                </div>
                <div className="text-center text-sm min-w-[220px]">
                    <p className="text-gray-600 mb-1">Bangkalan, {new Date(selectedBill?.updated_at || new Date()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="text-gray-500 mb-20 uppercase tracking-wider text-xs font-semibold">Bendahara Penerima</p>
                    <p className="font-bold text-gray-900 border-b border-gray-400 pb-1 inline-block min-w-[160px]">{settings?.receipt_wa?.receipt_signature_name || 'Bendahara Madrasah'}</p>
                </div>
            </div>
        </div>
        </>
    )
}
