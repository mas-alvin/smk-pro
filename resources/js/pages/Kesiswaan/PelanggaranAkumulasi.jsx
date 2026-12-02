import React, { useMemo } from 'react';
import { Link } from '@inertiajs/react';
import { useSelector } from 'react-redux';
import { AlertTriangle, ShieldAlert, Users } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/tables/DataTable';
import { Badge, Button } from '../../components/ui';

export default function KesiswaanPelanggaranAkumulasi() {
    const records = useSelector((state) => state.academic.pointRecords);

    const studentSummaries = useMemo(() => {
        const grouped = new Map();
        records
            .filter((r) => r.kind === 'PELANGGARAN')
            .forEach((r) => {
                if (!grouped.has(r.student_name)) {
                    grouped.set(r.student_name, {
                        student_name: r.student_name,
                        class_name: r.class_name,
                        campus: r.campus,
                        cases: 0,
                        total_points: 0,
                    });
                }
                const item = grouped.get(r.student_name);
                item.cases += 1;
                item.total_points += Number(r.points) || 0;
            });
        return Array.from(grouped.values()).sort((a, b) => b.total_points - a.total_points);
    }, [records]);

    const columns = useMemo(
        () => [
            { header: 'Nama Siswa', accessorKey: 'student_name', cell: ({ getValue }) => <span className="font-semibold text-slate-900">{getValue()}</span> },
            { header: 'Rombel', accessorKey: 'class_name' },
            { header: 'Unit SMK', accessorKey: 'campus', cell: ({ getValue }) => <Badge tone={getValue() === 'Putra' ? 'blue' : 'purple'}>{getValue()}</Badge> },
            { header: 'Jumlah Kasus', accessorKey: 'cases', cell: ({ getValue }) => <span className="font-semibold">{getValue()} Pelanggaran</span> },
            {
                header: 'Akumulasi Poin',
                accessorKey: 'total_points',
                cell: ({ getValue }) => <span className="font-mono font-bold text-rose-600">-{getValue()} Poin</span>,
            },
            {
                header: 'Ambang Eskalasi BK',
                accessorKey: 'total_points',
                id: 'escalation',
                cell: ({ getValue }) => {
                    const pts = Number(getValue());
                    if (pts >= 50) return <Badge tone="rose" dot>SP2 / Pemanggilan Wali</Badge>;
                    if (pts >= 25) return <Badge tone="amber" dot>SP1 / Konseling BK</Badge>;
                    return <Badge tone="slate">Pemantauan Wali Kelas</Badge>;
                },
            },
        ],
        [],
    );

    const spCount = studentSummaries.filter((s) => s.total_points >= 25).length;
    const highestPoints = studentSummaries[0]?.total_points || 0;

    return (
        <AppLayout
            title="Akumulasi Poin Pelanggaran"
            breadcrumb={[
                { label: 'Manajemen Pelanggaran', href: '/kesiswaan/pelanggaran' },
                { label: 'Akumulasi Poin Pelanggaran' },
            ]}
        >
            <PageHeader
                variant="list"
                icon={ShieldAlert}
                title="Akumulasi Poin Pelanggaran Siswa"
                description="Rekapitulasi total poin pelanggaran per siswa serta ambang batas eskalasi pembinaan (SP1, SP2, dan Pemanggilan Wali)."
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="SISWA TERDATA POIN (-)" value={studentSummaries.length} unit="Siswa" subtitle="Memiliki catatan pelanggaran" color="blue" icon={Users} />
                <StatCard title="PERLU ESKALASI SP1/SP2" value={spCount} unit="Siswa" subtitle="Akumulasi poin >= 25" color="orange" icon={AlertTriangle} />
                <StatCard title="AKUMULASI TERTINGGI" value={`-${highestPoints}`} unit="Poin" subtitle={studentSummaries[0]?.student_name || 'Belum ada kasus'} color="purple" icon={ShieldAlert} />
            </div>

            <DataTable
                title="Akumulasi Poin Pelanggaran per Siswa"
                subtitle="Diurutkan otomatis dari akumulasi pengurangan poin tertinggi untuk tindak lanjut Guru BK."
                countLabel="Siswa"
                searchPlaceholder="Cari nama siswa atau rombel..."
                data={studentSummaries}
                columns={columns}
                exportFilename="akumulasi-poin-pelanggaran.csv"
                actions={(
                    <Link href="/kesiswaan/pelanggaran">
                        <Button variant="secondary" size="sm">
                            Lihat Log Pelanggaran &rarr;
                        </Button>
                    </Link>
                )}
            />
        </AppLayout>
    );
}
