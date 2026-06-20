'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useSettings } from '@/hooks/use-settings'
import { Loader2 } from 'lucide-react'

export default function CetakKwitansi() {
    const params = useParams()
    const { settings, loading: settingsLoading } = useSettings()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [bill, setBill] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchBill = async () => {
            if (!params.id) return
            const supabase = createClient()
            const { data, error } = await supabase
                .from('bills')
                .select(`
                    *,
                    student:students(name, nis, parent_phone, phone),
                    class:classes(name),
                    category:categories(name)
                `)
                .eq('id', params.id)
                .single()
            
            if (!error && data) {
                setBill(data)
            }
            setLoading(false)
        }

        fetchBill()
    }, [params.id])

    useEffect(() => {
        if (!loading && !settingsLoading && bill) {
            // Beri sedikit jeda agar font/css termuat
            setTimeout(() => {
                window.print()
            }, 500)
        }
    }, [loading, settingsLoading, bill])

    const formatRupiah = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount)
    }

    if (loading || settingsLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                <span className="ml-2">Menyiapkan kwitansi...</span>
            </div>
        )
    }

    if (!bill) {
        return <div className="p-8 text-center text-red-500">Data tagihan tidak ditemukan.</div>
    }

    const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

    return (
        <div className="w-full bg-white text-black p-8 min-h-screen">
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
                <p className="text-sm font-mono text-gray-600">No: {bill.id.split('-')[0].toUpperCase()}</p>
            </div>
            
            {/* Receipt Details Box */}
            <div className="mb-12 max-w-3xl mx-auto bg-gray-50/50 p-8 rounded-2xl border border-gray-100">
                <table className="w-full text-left border-separate border-spacing-y-5 text-base">
                    <tbody>
                        <tr>
                            <td className="w-48 font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Telah Terima Dari</td>
                            <td className="w-4 text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 font-bold text-gray-900 text-lg">{bill.student?.name}</td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">NIS / Kelas</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 font-semibold text-gray-800">
                                {bill.student?.nis || '-'} / Kelas {bill.class?.name || '-'}
                            </td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Untuk Pembayaran</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle border-b border-dashed border-gray-300 pb-1 text-gray-800">
                                {bill.category?.name} Bulan {monthNames[bill.month - 1]} {bill.year}
                            </td>
                        </tr>
                        <tr>
                            <td className="font-semibold text-gray-500 uppercase tracking-wider text-xs align-middle">Jumlah Nominal</td>
                            <td className="text-gray-400 align-middle">:</td>
                            <td className="align-middle pt-1">
                                <span className="bg-emerald-50 text-emerald-800 px-5 py-2.5 font-mono font-bold rounded-lg border border-emerald-200 inline-block text-xl">
                                    {formatRupiah(bill.amount)}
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
                    <p className="text-gray-600 mb-1">Bangkalan, {new Date(bill.updated_at || new Date()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p className="text-gray-500 mb-20 uppercase tracking-wider text-xs font-semibold">Bendahara Penerima</p>
                    <p className="font-bold text-gray-900 border-b border-gray-400 pb-1 inline-block min-w-[160px]">{settings?.receipt_wa?.receipt_signature_name || 'Bendahara Madrasah'}</p>
                </div>
            </div>

            {/* Print button container - only visible on screen, hidden when actually printing */}
            <div className="fixed bottom-8 right-8 print:hidden">
                <button 
                    onClick={() => window.print()}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-full shadow-lg font-semibold flex items-center gap-2 transition-all hover:scale-105"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                    Cetak Sekali Lagi
                </button>
            </div>
        </div>
    )
}
