import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, CheckCircle2, Clock, ShieldAlert, FileText, Ban } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { useAppContext } from '../context/AppContext';
import { DepositRequest, WithdrawalRequest, UserRegistration, RequestStatus } from '../types';

type AnyRequest = 
  | (DepositRequest & { type: 'Deposit' }) 
  | (WithdrawalRequest & { type: 'Withdrawal' })
  | (UserRegistration & { type: 'Registration'; amount?: number; paymentMethod?: string });

export default function Status() {
  const location = useLocation();
  const { findRequestByIdOnServer } = useAppContext();
  
  const [searchId, setSearchId] = useState('');
  const [result, setResult] = useState<AnyRequest | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (idToSearch: string = searchId) => {
    const clean = idToSearch.trim().toUpperCase();
    if (!clean) return;
    
    setIsSearching(true);
    setHasSearched(true);
    try {
      const found = await findRequestByIdOnServer(clean);
      if (found) {
        if (found.type === 'Registration') {
          setResult({
            ...found,
            type: 'Registration',
            status: (found.status === 'Approved' ? 'Completed' : found.status) as RequestStatus,
            paymentMethod: 'Account Sign-up'
          });
        } else {
          setResult(found);
        }
      } else {
        setResult(null);
      }
    } catch {
      setResult(null);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    // If navigated from success modal with state
    if (location.state && location.state.requestId) {
      setSearchId(location.state.requestId);
      void handleSearch(location.state.requestId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const getTimelineSteps = (status: RequestStatus) => {
    const steps = [
      { id: 'Pending', label: 'SUBMITTED', icon: FileText },
      { id: 'Processing', label: 'PROCESSING', icon: Clock },
      { id: 'Verified', label: 'VERIFIED', icon: ShieldAlert },
      { id: 'Completed', label: 'COMPLETED', icon: CheckCircle2 }
    ];

    if (status === 'Rejected') {
      return [
        { id: 'Pending', label: 'SUBMITTED', icon: FileText, active: true },
        { id: 'Rejected', label: 'REJECTED', icon: Ban, active: true, error: true }
      ];
    }

    const currentIndex = steps.findIndex(s => s.id === status);
    
    return steps.map((step, index) => ({
      ...step,
      active: index <= (currentIndex !== -1 ? currentIndex : 0),
      isCurrent: index === currentIndex
    }));
  };

  return (
    <div className="flex-1 bg-white py-6 md:py-12 px-3 md:px-4">
      <div className="container mx-auto max-w-3xl">
        <div className="text-center mb-4 md:mb-10">
          <h1 className="text-xl md:text-4xl font-bold mb-1.5 md:mb-4">Track Your Request</h1>
          <p className="text-text-secondary text-xs md:text-base">Enter your Request ID to check the current status of your transaction.</p>
        </div>

        <Card className="mb-4 md:mb-8">
          <CardContent className="p-3 md:p-6">
            <div className="flex gap-2 md:gap-4">
              <Input
                placeholder="e.g. DEP-10482 or WD-10293"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value.toUpperCase())}
                className="font-mono text-xs md:text-sm"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <Button onClick={() => void handleSearch()} disabled={isSearching} className="px-4 md:px-8 min-w-[80px] md:min-w-[120px] text-xs md:text-base h-10 md:h-12">
                {isSearching ? 'CHECKING...' : 'CHECK'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {hasSearched && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {result ? (
              <Card>
                <CardContent className="p-4 md:p-8">
                  <div className="flex justify-between items-start mb-4 md:mb-8 pb-3 md:pb-6 border-b border-border-subtle">
                    <div>
                      <p className="text-xs md:text-sm text-text-secondary mb-0.5 md:mb-1">{result.type} Request</p>
                      <h2 className="text-lg md:text-2xl font-bold tracking-widest text-brand-primary">{result.id}</h2>
                    </div>
                    <Badge status={result.status} className="text-xs md:text-sm px-2.5 md:px-3 py-0.5 md:py-1" />
                  </div>
                  
                  <div className="relative">
                    <div className="absolute left-[27px] top-[30px] bottom-[30px] w-0.5 bg-border-subtle z-0 hidden md:block" />
                    
                    <div className="flex flex-col md:flex-row justify-between md:items-start gap-3 md:gap-8 relative z-10">
                      {getTimelineSteps(result.status).map((step, i) => {
                        const Icon = step.icon;
                        return (
                          <div key={step.id} className="flex md:flex-col items-center md:items-center gap-3 md:gap-3 text-left md:text-center w-full">
                            <div className={`h-9 w-9 md:h-14 md:w-14 rounded-full flex items-center justify-center shrink-0 border-2 md:border-4 border-bg-base z-10 transition-colors ${
                              step.error ? 'bg-red-500/20 text-red-500' :
                              step.isCurrent ? 'bg-brand-primary text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]' :
                              step.active ? 'bg-emerald-500/20 text-emerald-400' : 
                              'bg-white/5 text-text-secondary'
                            }`}>
                              <Icon className="w-4 h-4 md:w-6 md:h-6" />
                            </div>
                            <div>
                              <p className={`font-bold tracking-wider text-xs md:text-sm ${
                                step.error ? 'text-red-500' :
                                step.active ? 'text-gray-800 font-semibold' : 'text-text-secondary'
                              }`}>
                                {step.label}
                              </p>
                              {step.isCurrent && (
                                <p className="text-[10px] md:text-xs text-brand-primary mt-0.5">Current State</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  
                  <div className="mt-4 md:mt-10 bg-gray-50 rounded-lg p-3 md:p-6 grid grid-cols-2 gap-y-2 md:gap-y-4 gap-x-4 md:gap-x-8 text-xs md:text-sm border border-gray-200">
                    <div>
                      <p className="text-text-secondary mb-0.5">Amount</p>
                      <p className="font-bold text-sm md:text-lg text-gray-900">{result.amount != null ? `৳${result.amount}` : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-text-secondary mb-0.5">Date</p>
                      <p className="font-medium text-gray-800">{new Date(result.date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-text-secondary mb-0.5">Username</p>
                      <p className="font-medium truncate text-gray-800">{result.username}</p>
                    </div>
                    <div>
                      <p className="text-text-secondary mb-0.5">Method</p>
                      <p className="font-medium text-gray-800">{result.paymentMethod}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6 md:p-12 text-center">
                  <div className="h-12 w-12 md:h-16 md:w-16 bg-white/5 text-text-secondary rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4">
                    <Search className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  <h3 className="text-base md:text-xl font-semibold mb-1 md:mb-2">Request Not Found</h3>
                  <p className="text-text-secondary text-xs md:text-base">
                    We couldn't find any request matching "{searchId}". Please check the ID and try again.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
