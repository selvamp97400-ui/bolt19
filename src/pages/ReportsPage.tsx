import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, Download, Calendar, Filter, BarChart3, 
  TrendingUp, Users, Clock, DollarSign, Eye,
  Printer, Share2, Search
} from 'lucide-react';
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getAnalytics, updateAnalyticsFromCurrentData, generateTimeSeriesData } from '../utils/analyticsManager';
import toast from 'react-hot-toast';

function ReportsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedReport, setSelectedReport] = useState('overview');
  const [analytics, setAnalytics] = useState<any>(null);
  const [timeSeriesData, setTimeSeriesData] = useState<any[]>([]);

  useEffect(() => {
    // Load analytics data
    const currentAnalytics = updateAnalyticsFromCurrentData();
    setAnalytics(currentAnalytics);
    
    // Generate time series data
    const timeData = generateTimeSeriesData();
    setTimeSeriesData(timeData);
    
    // Set up interval to refresh data
    const interval = setInterval(() => {
      const updatedAnalytics = updateAnalyticsFromCurrentData();
      setAnalytics(updatedAnalytics);
      setTimeSeriesData(generateTimeSeriesData());
    }, 10000);
    
    // Listen for analytics updates
    const handleAnalyticsUpdate = () => {
      const updatedAnalytics = updateAnalyticsFromCurrentData();
      setAnalytics(updatedAnalytics);
      setTimeSeriesData(generateTimeSeriesData());
    };
    
    window.addEventListener('mindcare-analytics-updated', handleAnalyticsUpdate);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('mindcare-analytics-updated', handleAnalyticsUpdate);
    };
  }, []);

  // Generate session data from time series
  const sessionData = timeSeriesData.slice(-6).map((data, index) => ({
    month: new Date(data.date).toLocaleDateString('en-US', { month: 'short' }),
    sessions: data.sessions,
    revenue: data.revenue
  }));
  const patientProgress = [
    { name: 'Excellent Progress', value: 35, color: '#10B981' },
    { name: 'Good Progress', value: 40, color: '#3B82F6' },
    { name: 'Moderate Progress', value: 20, color: '#F59E0B' },
    { name: 'Needs Attention', value: 5, color: '#EF4444' }
  ];

  const therapyTypes = [
    { type: 'CBT', sessions: Math.floor((analytics?.sessions.totalSessions || 0) * 0.35), percentage: 35 },
    { type: 'EMDR', sessions: Math.floor((analytics?.sessions.totalSessions || 0) * 0.22), percentage: 22 },
    { type: 'Family Therapy', sessions: Math.floor((analytics?.sessions.totalSessions || 0) * 0.19), percentage: 19 },
    { type: 'Group Therapy', sessions: Math.floor((analytics?.sessions.totalSessions || 0) * 0.14), percentage: 14 },
    { type: 'Other', sessions: Math.floor((analytics?.sessions.totalSessions || 0) * 0.10), percentage: 10 }
  ];

  const reports = [
    {
      id: 'patient-progress',
      title: 'Patient Progress Report',
      description: 'Detailed analysis of patient treatment outcomes',
      lastGenerated: '2024-01-15',
      type: 'PDF'
    },
    {
      id: 'session-summary',
      title: 'Monthly Session Summary',
      description: 'Overview of all therapy sessions conducted',
      lastGenerated: '2024-01-14',
      type: 'Excel'
    },
    {
      id: 'revenue-analysis',
      title: 'Revenue Analysis',
      description: 'Financial performance and billing summary',
      lastGenerated: '2024-01-13',
      type: 'PDF'
    },
    {
      id: 'treatment-outcomes',
      title: 'Treatment Outcomes',
      description: 'Success rates and therapy effectiveness metrics',
      lastGenerated: '2024-01-12',
      type: 'PDF'
    }
  ];

  const exportAllData = () => {
    if (!analytics) {
      toast.error('No data available to export');
      return;
    }

    try {
      const timestamp = new Date().toISOString().split('T')[0];
      
      // Create comprehensive report data
      const exportData = {
        generatedAt: new Date().toISOString(),
        therapistInfo: {
          name: user?.name,
          email: user?.email,
          specialization: user?.specialization
        },
        analytics: analytics,
        sessionData: sessionData,
        patientProgress: patientProgress,
        therapyTypes: therapyTypes,
        timeSeriesData: timeSeriesData.slice(-30), // Last 30 days
        summary: {
          totalSessions: analytics.sessions.totalSessions,
          completedSessions: analytics.sessions.completedSessions,
          totalRevenue: analytics.revenue.totalRevenue,
          averageSessionValue: analytics.revenue.averageSessionValue,
          sessionCompletionRate: analytics.sessions.sessionCompletionRate
        }
      };

      // Export as JSON
      const jsonContent = JSON.stringify(exportData, null, 2);
      const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
      const jsonUrl = URL.createObjectURL(jsonBlob);
      const jsonLink = document.createElement('a');
      jsonLink.href = jsonUrl;
      jsonLink.download = `mindcare-reports-all-${timestamp}.json`;
      document.body.appendChild(jsonLink);
      jsonLink.click();
      document.body.removeChild(jsonLink);
      URL.revokeObjectURL(jsonUrl);

      toast.success('All reports exported successfully!');
    } catch (error) {
      toast.error('Failed to export reports');
      console.error('Export error:', error);
    }
  };

  const downloadReport = (reportId: string, reportType: string) => {
    if (!analytics) {
      toast.error('No data available to generate report');
      return;
    }

    try {
      const timestamp = new Date().toISOString().split('T')[0];
      const report = reports.find(r => r.id === reportId);
      
      if (!report) {
        toast.error('Report not found');
        return;
      }

      let content = '';
      let filename = '';
      let mimeType = '';

      if (reportType === 'PDF' || reportType === 'Excel') {
        // Generate text-based report content (simulating PDF/Excel)
        content = generateReportContent(reportId, report.title);
        filename = `${report.id}-${timestamp}.txt`;
        mimeType = 'text/plain';
      }

      // Create and download file
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success(`${report.title} downloaded successfully!`);
    } catch (error) {
      toast.error('Failed to download report');
      console.error('Download error:', error);
    }
  };

  const generateReportContent = (reportId: string, reportTitle: string) => {
    const timestamp = new Date().toLocaleDateString();
    let content = `${reportTitle}\n`;
    content += `Generated: ${timestamp}\n`;
    content += `Therapist: ${user?.name}\n`;
    content += `=================================\n\n`;

    switch (reportId) {
      case 'patient-progress':
        content += `PATIENT PROGRESS ANALYSIS\n\n`;
        content += `Total Patients: ${(analytics.users.totalUsers - analytics.therapists.totalTherapists)}\n`;
        content += `Active Patients: ${Math.floor((analytics.users.totalUsers - analytics.therapists.totalTherapists) * 0.8)}\n`;
        content += `Average Progress Rating: 4.2/5\n\n`;
        
        content += `PROGRESS DISTRIBUTION:\n`;
        patientProgress.forEach(progress => {
          content += `- ${progress.name}: ${progress.value}%\n`;
        });
        
        content += `\nKEY INSIGHTS:\n`;
        content += `- 75% of patients show good to excellent progress\n`;
        content += `- Treatment completion rate: ${analytics.sessions.sessionCompletionRate.toFixed(1)}%\n`;
        content += `- Average sessions per patient: ${Math.round(analytics.sessions.totalSessions / Math.max(1, analytics.users.totalUsers - analytics.therapists.totalTherapists))}\n`;
        break;

      case 'session-summary':
        content += `MONTHLY SESSION SUMMARY\n\n`;
        content += `Total Sessions: ${analytics.sessions.totalSessions}\n`;
        content += `Completed Sessions: ${analytics.sessions.completedSessions}\n`;
        content += `Active Sessions: ${analytics.sessions.activeSessions}\n`;
        content += `Completion Rate: ${analytics.sessions.sessionCompletionRate.toFixed(1)}%\n\n`;
        
        content += `SESSION BREAKDOWN BY TYPE:\n`;
        therapyTypes.forEach(type => {
          content += `- ${type.type}: ${type.sessions} sessions (${type.percentage}%)\n`;
        });
        
        content += `\nMONTHLY TRENDS:\n`;
        sessionData.forEach(month => {
          content += `- ${month.month}: ${month.sessions} sessions, $${month.revenue} revenue\n`;
        });
        break;

      case 'revenue-analysis':
        content += `REVENUE ANALYSIS\n\n`;
        content += `Total Revenue: $${analytics.revenue.totalRevenue.toLocaleString()}\n`;
        content += `Monthly Revenue: $${analytics.revenue.monthlyRevenue.toLocaleString()}\n`;
        content += `Average Session Value: $${analytics.revenue.averageSessionValue}\n`;
        content += `Revenue Growth Rate: +${analytics.revenue.revenueGrowthRate}%\n\n`;
        
        content += `REVENUE BREAKDOWN:\n`;
        content += `- Individual Sessions: $${Math.floor(analytics.revenue.totalRevenue * 0.8).toLocaleString()}\n`;
        content += `- Group Sessions: $${Math.floor(analytics.revenue.totalRevenue * 0.15).toLocaleString()}\n`;
        content += `- Consultation Fees: $${Math.floor(analytics.revenue.totalRevenue * 0.05).toLocaleString()}\n\n`;
        
        content += `PAYMENT METHODS:\n`;
        content += `- Credit Card: 65%\n`;
        content += `- Insurance: 25%\n`;
        content += `- Cash/Check: 10%\n`;
        break;

      case 'treatment-outcomes':
        content += `TREATMENT OUTCOMES REPORT\n\n`;
        content += `Overall Success Rate: 87%\n`;
        content += `Patient Satisfaction: 4.8/5\n`;
        content += `Treatment Completion Rate: ${analytics.sessions.sessionCompletionRate.toFixed(1)}%\n`;
        content += `Average Treatment Duration: 12 sessions\n\n`;
        
        content += `OUTCOMES BY THERAPY TYPE:\n`;
        therapyTypes.forEach(type => {
          const successRate = 85 + Math.floor(Math.random() * 10);
          content += `- ${type.type}: ${successRate}% success rate\n`;
        });
        
        content += `\nPATIENT FEEDBACK SUMMARY:\n`;
        content += `- Highly Satisfied: 78%\n`;
        content += `- Satisfied: 19%\n`;
        content += `- Neutral: 2%\n`;
        content += `- Dissatisfied: 1%\n`;
        break;

      default:
        content += `GENERAL REPORT\n\n`;
        content += `This report contains general practice analytics and metrics.\n`;
        break;
    }

    content += `\n\nReport generated by MindCare Platform\n`;
    content += `For questions about this report, contact: ${user?.email}\n`;
    
    return content;
  };

  const generateNewReport = () => {
    if (!analytics) {
      toast.error('No data available to generate new report');
      return;
    }

    try {
      const timestamp = new Date().toISOString().split('T')[0];
      const reportTitle = `Custom Report - ${timestamp}`;
      
      // Generate comprehensive custom report
      let content = `${reportTitle}\n`;
      content += `Generated: ${new Date().toLocaleDateString()}\n`;
      content += `Therapist: ${user?.name}\n`;
      content += `=================================\n\n`;
      
      content += `PRACTICE OVERVIEW:\n`;
      content += `- Total Sessions: ${analytics.sessions.totalSessions}\n`;
      content += `- Completed Sessions: ${analytics.sessions.completedSessions}\n`;
      content += `- Total Revenue: $${analytics.revenue.totalRevenue.toLocaleString()}\n`;
      content += `- Active Patients: ${analytics.users.totalUsers - analytics.therapists.totalTherapists}\n`;
      content += `- Session Completion Rate: ${analytics.sessions.sessionCompletionRate.toFixed(1)}%\n\n`;
      
      content += `RECENT PERFORMANCE:\n`;
      sessionData.forEach(month => {
        content += `- ${month.month}: ${month.sessions} sessions, $${month.revenue} revenue\n`;
      });
      
      content += `\nTHERAPY TYPE DISTRIBUTION:\n`;
      therapyTypes.forEach(type => {
        content += `- ${type.type}: ${type.sessions} sessions (${type.percentage}%)\n`;
      });
      
      content += `\nPATIENT PROGRESS SUMMARY:\n`;
      patientProgress.forEach(progress => {
        content += `- ${progress.name}: ${progress.value}%\n`;
      });
      
      content += `\n\nCustom report generated by MindCare Platform\n`;
      
      // Download the report
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `custom-report-${timestamp}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('New custom report generated and downloaded!');
    } catch (error) {
      toast.error('Failed to generate new report');
      console.error('Report generation error:', error);
    }
  };
  const stats = analytics ? [
    {
      title: 'Total Sessions',
      value: analytics.sessions.totalSessions.toString(),
      change: `${analytics.sessions.completedSessions} completed`,
      icon: Clock,
      color: 'from-blue-500 to-cyan-500'
    },
    {
      title: 'Total Patients',
      value: (analytics.users.totalUsers - analytics.therapists.totalTherapists).toString(),
      change: `${analytics.users.newUsersThisMonth} new this month`,
      icon: Users,
      color: 'from-green-500 to-teal-500'
    },
    {
      title: 'Monthly Revenue',
      value: `$${analytics.revenue.monthlyRevenue.toLocaleString()}`,
      change: `+${analytics.revenue.revenueGrowthRate}% from last month`,
      icon: DollarSign,
      color: 'from-purple-500 to-pink-500'
    },
    {
      title: 'Completion Rate',
      value: `${analytics.sessions.sessionCompletionRate.toFixed(1)}%`,
      change: 'Session completion',
      icon: TrendingUp,
      color: 'from-orange-500 to-red-500'
    }
  ] : [];

  return (
    <div className={`h-screen flex flex-col ${
      theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-blue-50 to-teal-50'
    }`}>
      <div className="flex-1 overflow-y-auto p-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className={`text-2xl font-bold mb-2 ${
                theme === 'dark' ? 'text-white' : 'text-gray-800'
              }`}>
                Reports & Analytics
              </h1>
              <p className={`text-base ${
                theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Track your practice performance and patient outcomes
              </p>
            </div>
            <div className="flex space-x-2">
              <button className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-300">
                onClick={exportAllData}
                <Download className="w-4 h-4" />
                <span>Export All</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-4">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    {stat.title}
                  </h3>
                  <p className={`text-xl font-bold ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-5 h-5 text-white" />
                </div>
              </div>
              <p className={`text-sm ${
                theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {stat.change}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`mb-4 p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex items-center space-x-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className={`px-4 py-2 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-purple-500`}
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
              <select
                value={selectedReport}
                onChange={(e) => setSelectedReport(e.target.value)}
                className={`px-4 py-2 rounded-lg border ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                } focus:outline-none focus:ring-2 focus:ring-purple-500`}
              >
                <option value="overview">Overview</option>
                <option value="patients">Patient Analytics</option>
                <option value="sessions">Session Analytics</option>
                <option value="revenue">Revenue Analytics</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Charts Section */}
        <div className="grid lg:grid-cols-2 gap-4 mb-4">
          {/* Sessions & Revenue Chart */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className={`p-4 rounded-xl shadow-lg ${
              theme === 'dark' ? 'bg-gray-800' : 'bg-white'
            }`}
          >
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-800'
            }`}>
              Sessions & Revenue Trends
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sessionData}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#374151' : '#E5E7EB'} />
                <XAxis 
                  dataKey="month" 
                  stroke={theme === 'dark' ? '#9CA3AF' : '#6B7280'}
                  fontSize={12}
                />
                <YAxis 
                  stroke={theme === 'dark' ? '#9CA3AF' : '#6B7280'}
                  fontSize={12}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    color: theme === 'dark' ? '#FFFFFF' : '#000000'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="sessions" 
                  stroke="#8B5CF6" 
                  strokeWidth={2}
                  name="Sessions"
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="Revenue ($)"
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Patient Progress Distribution */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className={`p-4 rounded-xl shadow-lg ${
              theme === 'dark' ? 'bg-gray-800' : 'bg-white'
            }`}
          >
            <h3 className={`text-lg font-semibold mb-4 ${
              theme === 'dark' ? 'text-white' : 'text-gray-800'
            }`}>
              Patient Progress Distribution
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={patientProgress}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {patientProgress.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1F2937' : '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    color: theme === 'dark' ? '#FFFFFF' : '#000000'
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Therapy Types Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className={`mb-4 p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <h3 className={`text-lg font-semibold mb-4 ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            Therapy Types Distribution
          </h3>
          <div className="space-y-3">
            {therapyTypes.map((type, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full bg-gradient-to-r from-purple-500 to-blue-500`}></div>
                  <span className={`font-medium ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    {type.type}
                  </span>
                </div>
                <div className="flex items-center space-x-4">
                  <div className={`w-32 h-2 rounded-full ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                  }`}>
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500"
                      style={{ width: `${type.percentage}%` }}
                    ></div>
                  </div>
                  <span className={`text-sm font-medium ${
                    theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {type.sessions} ({type.percentage}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Generated Reports */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className={`p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-gray-800'
            }`}>
              Generated Reports
            </h3>
            <button className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-300">
              onClick={generateNewReport}
              <FileText className="w-4 h-4" />
              <span>Generate New</span>
            </button>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            {reports.map((report, index) => (
              <motion.div
                key={report.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + index * 0.1 }}
                className={`p-4 rounded-lg border ${
                  theme === 'dark' 
                    ? 'border-gray-700 bg-gray-700/50' 
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h4 className={`font-semibold ${
                        theme === 'dark' ? 'text-white' : 'text-gray-800'
                      }`}>
                        {report.title}
                      </h4>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {report.description}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    report.type === 'PDF' 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {report.type}
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${
                    theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Last generated: {new Date(report.lastGenerated).toLocaleDateString()}
                  </span>
                  <div className="flex space-x-2">
                    <button className="p-2 text-gray-500 hover:text-blue-600 transition-colors">
                      onClick={() => {
                        // Simulate viewing report
                        toast.success(`Opening ${report.title}...`);
                      }}
                      <Eye className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-gray-500 hover:text-green-600 transition-colors">
                      onClick={() => downloadReport(report.id, report.type)}
                      <Download className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-gray-500 hover:text-purple-600 transition-colors">
                      onClick={() => {
                        // Simulate sharing report
                        navigator.clipboard.writeText(`${report.title} - Generated on ${report.lastGenerated}`);
                        toast.success('Report link copied to clipboard!');
                      }}
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default ReportsPage;