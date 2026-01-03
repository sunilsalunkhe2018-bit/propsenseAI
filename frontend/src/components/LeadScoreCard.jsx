import React from 'react';
import {
  Flame,
  ThermometerSun,
  Snowflake,
  TrendingUp,
  TrendingDown,
  Target,
  BarChart3
} from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';

const LeadScoreCard = ({ score, compact = false }) => {
  if (!score) return null;

  const getScoreColor = () => {
    if (score.total_score >= 70) return { text: 'text-red-600', bg: 'bg-red-500', light: 'bg-red-100' };
    if (score.total_score >= 50) return { text: 'text-orange-600', bg: 'bg-orange-500', light: 'bg-orange-100' };
    return { text: 'text-blue-600', bg: 'bg-blue-500', light: 'bg-blue-100' };
  };

  const getScoreIcon = () => {
    if (score.score_label === 'hot') return <Flame className="w-5 h-5" />;
    if (score.score_label === 'warm') return <ThermometerSun className="w-5 h-5" />;
    return <Snowflake className="w-5 h-5" />;
  };

  const colors = getScoreColor();

  if (compact) {
    return (
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${colors.light}`}>
        <span className={colors.text}>{getScoreIcon()}</span>
        <span className={`font-bold ${colors.text}`}>{score.total_score}</span>
        <span className="text-sm text-gray-600">/ 100</span>
      </div>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        {/* Score Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 ${colors.light} rounded-full flex items-center justify-center ${colors.text}`}>
              {getScoreIcon()}
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-bold ${colors.text}`}>{score.total_score}</span>
                <span className="text-gray-500">/ 100</span>
              </div>
              <span className={`text-sm font-medium uppercase ${colors.text}`}>
                {score.score_label} Lead
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Conversion Probability</div>
            <div className="text-xl font-bold text-gray-900">
              {score.conversion_probability?.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Score Breakdown */}
        {score.breakdown && (
          <div className="space-y-3 mb-6">
            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Score Breakdown
            </h4>
            
            <ScoreBar label="Market Trend" value={score.breakdown.market_trend_score} />
            <ScoreBar label="Buyer Profile" value={score.breakdown.buyer_profile_score} />
            <ScoreBar label="Communication" value={score.breakdown.communication_score} />
            <ScoreBar label="Property Match" value={score.breakdown.property_match_score} />
            <ScoreBar label="Engagement" value={score.breakdown.engagement_score} />
            <ScoreBar label="Financial Ready" value={score.breakdown.financial_readiness_score} />
          </div>
        )}

        {/* AI Insights */}
        {score.ai_insights && (
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-4 border border-indigo-100">
            <h4 className="text-sm font-semibold text-indigo-900 mb-2">AI Insights</h4>
            <p className="text-sm text-indigo-800">{score.ai_insights}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ScoreBar = ({ label, value }) => {
  const getBarColor = (val) => {
    if (val >= 70) return 'bg-green-500';
    if (val >= 50) return 'bg-yellow-500';
    return 'bg-red-400';
  };

  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium text-gray-900">{value?.toFixed(0)}</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full ${getBarColor(value)} transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
};

export default LeadScoreCard;
