import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Award, CheckCircle2, Star, Trophy } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button } from '../../components/ui';

export default function KesiswaanPrestasiPeringkat() {
    const records = useSelector((state) => state.academic.pointRecords);

    const studentSummaries = useMemo(() => {
        const grouped = new Map();
        records
            .filter((r) => r.kind === 'PRESTASI')
            .forEach((r) => {
                if (!grouped.has(r.student_name)) {
                    grouped.set(r.student_name, {
                        student_name: r.student_name,
                        class_name: r.class_name,
                        campus: r.campus,
                        count: 0,
                        total_points: 0,
                    });
                }
                const item = grouped.get(r.student_name);
                item.count += 1;
                item.total_points += Number(r.points) || 0;
            });
        return Array.from(grouped.values())
            .sort((a, b) => b.total_points - a.total_points)
            .map((row, index) => ({ ...row, rank: index + 1 }));
    }, [records]);

    const columns = useMemo(
        () => [
            {
                header: 'Peringkat',
                accessorKey: 'rank',
                cell: ({ getValue }) => (
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-sm text-xs font-bold ${
                        getValue() === 1 ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-slate-100 text-slate-700'
                    }`}>
                        #{getValue()}
                    </span>
                ),
            },
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'class_name' },
            { header: 'Kampus', accessorKey: 'campus', cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge> },
            { header: 'Jumlah Prestasi', accessorKey: 'count', cell: ({ getValue }) => <span className="font-semibold">{getValue()} Sertifikat</span> },
            {
                header: 'Total Poin Prestasi',
                accessorKey: 'total_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-emerald-700">+{getValue()} Poin</span>,
            },
        ],
        [],
    );

    const topStudent = studentSummaries[0];

    return (
        <AppLayout
            title="Peringkat Poin Siswa"
            breadcrumb={[
                { label: 'Beranda', href: '/admin/dashboard' },
                { label: 'Manajemen Prestasi', href: '/kesiswaan/prestasi' },
                { label: 'Peringkat Poin Siswa' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={Star}
                title="Peringkat Akumulasi Poin Prestasi Siswa"
                description="Rekap klasemen poin apresiasi per siswa sebagai dasar pertimbangan beasiswa, siswa teladan, dan rapor sikap."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="PERINGKAT #1 SAAT INI" value={topStudent ? `+${topStudent.total_points}` : '+0'} unit="Poin" subtitle={topStudent?.student_name || '-'} color="emerald" icon={Trophy} />
                <StatCard title="SISWA MASUK KLASEMEN" value={studentSummaries.length} unit="Siswa" subtitle="Memiliki catatan prestasi aktif" color="blue" icon={Award} />
                <StatCard title="STATUS VALIDASI" value="Terverifikasi" subtitle="Sinkron langsung dengan riwayat" color="purple" icon={CheckCircle2} />
            </div>

            <DataTable
                title="Klasemen Poin Prestasi Siswa"
                subtitle="Diurutkan otomatis berdasarkan akumulasi poin apresiasi tertinggi."
                countLabel="Siswa"
                searchPlaceholder="Cari nama siswa atau rombel..."
                data={studentSummaries}
                columns={columns}
                exportFilename="peringkat-poin-prestasi.csv"
                actions={(
                    <Button href="/kesiswaan/prestasi" variant="secondary" size="sm">
                        Lihat Riwayat Prestasi →
                    </Button>
                )}
            />
        </AppLayout>
    );
}
