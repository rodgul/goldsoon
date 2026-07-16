import { Layout } from "@/components/layout";
import { useGetPatientReport, useGetFinancialReport } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function Reports() {
  const { data: patientReport, isLoading: isLoadingPatients } = useGetPatientReport();
  const { data: financialReport, isLoading: isLoadingFinance } = useGetFinancialReport();

  const COLORS = ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe'];
  
  const genderData = patientReport?.byGender.map(g => ({ name: g.gender, value: g.count })) || [];
  const bloodData = patientReport?.byBloodGroup.map(b => ({ name: b.bloodGroup, value: b.count })) || [];

  return (
    <Layout title="Analytics & Reports">
      <div className="flex flex-col gap-8">
        
        {/* Finance Snapshot */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Financial Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <p className="text-sm font-medium text-slate-500 mb-2">Total Revenue</p>
                <p className="text-3xl font-bold text-slate-900">
                  {isLoadingFinance ? <Skeleton className="h-8 w-24" /> : `$${financialReport?.totalRevenue.toLocaleString()}`}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm font-medium text-slate-500 mb-2">Total Expenses</p>
                <p className="text-3xl font-bold text-red-600">
                  {isLoadingFinance ? <Skeleton className="h-8 w-24" /> : `$${financialReport?.totalExpenses.toLocaleString()}`}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <p className="text-sm font-medium text-slate-500 mb-2">Payroll Expenses</p>
                <p className="text-3xl font-bold text-orange-600">
                  {isLoadingFinance ? <Skeleton className="h-8 w-24" /> : `$${financialReport?.payrollExpenses.toLocaleString()}`}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-blue-600 text-white border-none shadow-md">
              <CardContent className="p-6">
                <p className="text-sm font-medium text-blue-100 mb-2">Net Income</p>
                <p className="text-3xl font-bold text-white">
                  {isLoadingFinance ? <Skeleton className="h-8 w-24 bg-blue-400" /> : `$${financialReport?.netIncome.toLocaleString()}`}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Patient Analytics */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Patient Demographics</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Patients by Gender</CardTitle>
              </CardHeader>
              <CardContent className="h-80 flex justify-center">
                {isLoadingPatients ? (
                  <Skeleton className="h-full w-full rounded-full" />
                ) : genderData.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-500">No data available</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genderData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {genderData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">Blood Group Distribution</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                {isLoadingPatients ? (
                  <Skeleton className="h-full w-full" />
                ) : bloodData.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-slate-500">No data available</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bloodData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <RechartsTooltip cursor={{fill: '#f8fafc'}} />
                      <Bar dataKey="value" fill="#0284c7" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

      </div>
    </Layout>
  );
}
