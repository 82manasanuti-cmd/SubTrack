
'use client';

import * as React from 'react';
import type { Subscription } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, FileWarning, Loader2, PlusCircle, Sparkles, Wand2, ArrowUpCircle, ArrowDownCircle, PauseCircle, PlayCircle, ChevronDown, Bell, CheckCircle } from 'lucide-react';
import { format, differenceInDays, isBefore, addMonths, addYears, formatDistanceToNow } from 'date-fns';
import { formatCurrency, cn } from '@/lib/utils';
import { AddSubscriptionSheet } from './add-subscription-sheet';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Image from 'next/image';
import { CategoryIcon } from './icons';
import { useToast } from '@/hooks/use-toast';
import { analyzeFreeTrials } from '@/lib/actions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { useHydrationSafeDate } from '@/hooks/use-hydration-safe-date';
import { RenewalReminderDialog } from './renewal-reminder-dialog';

const logoIdMap: Record<string, string> = {
  'Netflix': 'netflix-4',
  'Spotify Premium': 'spotify-2',
  'Adobe Creative Cloud': 'adobe-creative-cloud-2020',
  'iCloud+ 200GB': 'icloud-1',
  'Planet Fitness': 'planet-fitness',
  'Disney+ (Annual)': 'disney--1',
  'HBO Max Trial': 'hbo-max',
  'YouTube Premium': 'youtube-premium',
  'Duolingo': 'duolingo-logo',
  'Amazon Prime Video': 'amazon-prime-video',
};

type Activity = {
    id: string;
    type: 'renewed' | 'snoozed';
    subscriptionName: string;
    timestamp: Date;
};

export function Dashboard({ initialSubscriptions }: { initialSubscriptions: Subscription[] }) {
  const [subscriptions, setSubscriptions] = React.useState<Subscription[]>(initialSubscriptions);
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const { toast } = useToast();
  const safeToday = useHydrationSafeDate();

  const [renewalModalOpen, setRenewalModalOpen] = React.useState(false);
  const [currentRenewalSub, setCurrentRenewalSub] = React.useState<Subscription | null>(null);
  const [snoozedSubs, setSnoozedSubs] = React.useState<Record<string, Date>>({});
  const [activityLog, setActivityLog] = React.useState<Activity[]>([]);


  React.useEffect(() => {
    if (!safeToday) return;

    const upcomingRenewals = subscriptions
      .filter(sub => sub.status !== 'paused' && !sub.isFreeTrial && isBefore(safeToday, sub.renewalDate))
      .map(sub => ({...sub, daysUntilRenewal: differenceInDays(sub.renewalDate, safeToday)}))
      .filter(sub => sub.daysUntilRenewal <= 7)
      .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);

    if (upcomingRenewals.length === 0) return;

    const nextRenewal = upcomingRenewals.find(sub => {
        const snoozedUntil = snoozedSubs[sub.id];
        return !snoozedUntil || isBefore(snoozedUntil, safeToday);
    });

    if (nextRenewal) {
      setCurrentRenewalSub(nextRenewal);
      setRenewalModalOpen(true);
    }
  }, [subscriptions, safeToday, snoozedSubs]);


  const handleAddSubscription = (newSubscription: Omit<Subscription, 'id' | 'status'>) => {
    setSubscriptions(prev => [...prev, { ...newSubscription, id: crypto.randomUUID(), status: 'active' }].sort((a, b) => a.renewalDate.getTime() - b.renewalDate.getTime()));
  };

  const handlePauseToggle = (id: string) => {
    setSubscriptions(prev =>
      prev.map(sub =>
        sub.id === id
          ? { ...sub, status: sub.status === 'paused' ? 'active' : 'paused' }
          : sub
      )
    );
  };
  
  const handleAnalyzeSubscriptions = async () => {
    setIsAnalyzing(true);
    const result = await analyzeFreeTrials(subscriptions);
    setIsAnalyzing(false);

    if (result.success && result.data) {
      const updatedSubs = subscriptions.map(sub => {
        const analysis = result.data.find(a => a.name === sub.name);
        if (analysis && analysis.isFreeTrial) {
          return { ...sub, isFreeTrial: true, autoExpiryAlert: analysis.autoExpiryAlert };
        }
        return sub;
      });
      setSubscriptions(updatedSubs);
      const freeTrialsFound = updatedSubs.filter(s => s.isFreeTrial && s.autoExpiryAlert).length;
      toast({
        title: "Analysis Complete",
        description: freeTrialsFound > 0 
          ? `Found ${freeTrialsFound} free trial(s) and set auto-expiry alerts.`
          : `No new free trials were detected.`,
      });
    } else {
       toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: result.error || "An unknown error occurred.",
      });
    }
  };

  const handlePlanChange = (subscriptionId: string, planName: string) => {
    setSubscriptions(prev =>
      prev.map(sub => {
        if (sub.id === subscriptionId) {
          const newPlan = sub.plans?.find(p => p.name === planName);
          if (newPlan) {
            return { ...sub, selectedPlan: planName, price: newPlan.price };
          }
        }
        return sub;
      })
    );
  };

  const { monthlyTotal } = React.useMemo(() => {
    return subscriptions.reduce(
      (acc, sub) => {
        if (!sub.isFreeTrial && sub.status !== 'paused') {
          const monthlyPrice = sub.billingCycle === 'yearly' ? sub.price / 12 : sub.price;
          acc.monthlyTotal += monthlyPrice;
        }
        return acc;
      },
      { monthlyTotal: 0 }
    );
  }, [subscriptions]);
  
  const yearlyTotalCalculated = monthlyTotal * 12;

  const upcomingRenewals = React.useMemo(() => {
    if (!safeToday) return [];
    return subscriptions
      .filter(sub => sub.status !== 'paused' && !sub.isFreeTrial)
      .map(sub => ({...sub, daysUntilRenewal: differenceInDays(sub.renewalDate, safeToday)}))
      .filter(sub => sub.daysUntilRenewal <= 30 && isBefore(safeToday, sub.renewalDate))
      .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);
  }, [subscriptions, safeToday]);
  
  const expenseByCategory = React.useMemo(() => {
     const categories: Record<string, number> = { Entertainment: 0, Work: 0, Lifestyle: 0, Utilities: 0, Education: 0, Other: 0 };
     subscriptions.forEach(sub => {
       if (!sub.isFreeTrial && sub.status !== 'paused') {
         const monthlyPrice = sub.billingCycle === 'yearly' ? sub.price / 12 : sub.price;
         categories[sub.category] = (categories[sub.category] || 0) + monthlyPrice;
       }
     });
     return Object.entries(categories).map(([name, total]) => ({ name, total })).filter(c => c.total > 0).sort((a,b) => b.total - a.total);
  }, [subscriptions]);

  const usageColorMap = {
    most: 'bg-green-500',
    minimal: 'bg-yellow-500',
    least: 'bg-red-500',
  };

    const handleSnooze = (sub: Subscription) => {
        if (!safeToday) return;
        const tomorrow = new Date(safeToday);
        tomorrow.setDate(tomorrow.getDate() + 1);
        setSnoozedSubs(prev => ({ ...prev, [sub.id]: tomorrow }));
        setActivityLog(prev => [{ id: crypto.randomUUID(), type: 'snoozed', subscriptionName: sub.name, timestamp: new Date() }, ...prev].slice(0, 5));
        setRenewalModalOpen(false);
        toast({ title: 'Snoozed!', description: 'Reminder is snoozed for 24 hours.' });
    };

    const handleMarkAsRenewed = (sub: Subscription) => {
        const newRenewalDate = sub.billingCycle === 'monthly'
            ? addMonths(sub.renewalDate, 1)
            : addYears(sub.renewalDate, 1);

        setSubscriptions(prev =>
            prev.map(s =>
                s.id === sub.id
                    ? { ...s, renewalDate: newRenewalDate, previousPrice: s.price }
                    : s
            )
        );
        setActivityLog(prev => [{ id: crypto.randomUUID(), type: 'renewed', subscriptionName: sub.name, timestamp: new Date() }, ...prev].slice(0, 5));
        setRenewalModalOpen(false);
        toast({ title: 'Renewed!', description: `${sub.name} has been marked as renewed.` });
    };

  return (
    <TooltipProvider>
    <div className="w-full max-w-7xl mx-auto p-4 md:p-8">
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground font-headline">SubTrack</h1>
        </div>
        <div className="flex items-center gap-2">
           <Button variant="outline" onClick={handleAnalyzeSubscriptions} disabled={isAnalyzing}>
            {isAnalyzing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="mr-2 h-4 w-4" />
            )}
            Analyze Trials
          </Button>
          <Button onClick={() => setIsSheetOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Add Subscription
          </Button>
        </div>
      </header>

      <main className="grid gap-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <CardDescription>Total Monthly Spend</CardDescription>
              <CardTitle className="text-4xl font-bold">{formatCurrency(monthlyTotal)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Total Yearly Spend</CardDescription>
              <CardTitle className="text-4xl font-bold">{formatCurrency(yearlyTotalCalculated)}</CardTitle>
            </CardHeader>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>Upcoming Renewals</CardTitle>
              <CardDescription>Charges in the next 30 days.</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingRenewals.length > 0 ? (
                <ul className="space-y-3">
                  {upcomingRenewals.slice(0, 3).map(sub => (
                    <li key={sub.id} className="flex items-center justify-between text-sm">
                      <span className="font-medium">{sub.name}</span>
                      <span className="text-muted-foreground">{formatCurrency(sub.price)} in {sub.daysUntilRenewal}d</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No upcoming renewals.</p>
              )}
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>Activity</CardTitle>
              <CardDescription>Recent actions you've taken.</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLog.length > 0 ? (
                <ul className="space-y-3">
                  {activityLog.map(activity => (
                    <li key={activity.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        {activity.type === 'renewed' ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Bell className="w-4 h-4 text-amber-500" />}
                        <div>
                            <span className="font-medium">{activity.subscriptionName}</span>
                            <span className="text-muted-foreground ml-2">{activity.type}</span>
                        </div>
                      </div>
                      <span className="text-muted-foreground">
                        {formatDistanceToNow(activity.timestamp, { addSuffix: true })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No recent activity.</p>
              )}
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>All Subscriptions</CardTitle>
            <CardDescription>Here is a list of all your active subscriptions.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Renewal Date</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.map(sub => {
                  const logoId = logoIdMap[sub.name];
                  const logo = PlaceHolderImages.find(p => p.id === logoId);
                  const daysUntilRenewal = safeToday ? differenceInDays(sub.renewalDate, safeToday) : null;
                  const priceIncreased = sub.previousPrice && sub.price > sub.previousPrice;
                  const priceDecreased = sub.previousPrice && sub.price < sub.previousPrice;
                  const isPaused = sub.status === 'paused';
                  
                  return (
                    <TableRow key={sub.id} className={cn(isPaused && 'opacity-50')}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          {logo ? (
                            <Image src={logo.imageUrl} alt={logo.description} width={40} height={40} className="rounded-md object-contain" data-ai-hint={logo.imageHint} />
                          ) : (
                            <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center">
                               <CategoryIcon category={sub.category} className="w-5 h-5 text-muted-foreground" />
                            </div>
                          )}
                          <div className='flex items-center gap-2'>
                              {sub.usage && (
                                <span className={cn('h-2.5 w-2.5 rounded-full', usageColorMap[sub.usage])}></span>
                              )}
                              <div className='flex flex-col'>
                                  <span>{sub.name}</span>
                                  <div className="flex items-center gap-2">
                                    {sub.isFreeTrial && <Badge variant="secondary" className="w-fit mt-1">Free Trial</Badge>}
                                    {isPaused && <Badge variant="outline" className="w-fit mt-1">Paused</Badge>}
                                  </div>
                              </div>
                          </div>
                        </div>
                      </TableCell>
                       <TableCell>
                        {sub.plans && sub.plans.length > 1 ? (
                           <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" className="flex items-center gap-1">
                                {sub.selectedPlan}
                                <ChevronDown className="w-4 h-4" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-48 p-1">
                              {sub.plans.map(plan => (
                                <Button
                                  key={plan.name}
                                  variant="ghost"
                                  className="w-full justify-start"
                                  onClick={() => handlePlanChange(sub.id, plan.name)}
                                >
                                  {plan.name}
                                </Button>
                              ))}
                            </PopoverContent>
                          </Popover>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                       <TableCell>
                         <Badge variant="outline" className="flex items-center gap-2 w-fit">
                          <CategoryIcon category={sub.category} className="w-3.5 h-3.5" />
                          {sub.category}
                         </Badge>
                       </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {priceIncreased && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button>
                                  <ArrowUpCircle className="w-4 h-4 text-destructive" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Price increased from {formatCurrency(sub.previousPrice!)}</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                           {priceDecreased && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button>
                                  <ArrowDownCircle className="w-4 h-4 text-emerald-500" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Price decreased from {formatCurrency(sub.previousPrice!)}</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                          <span>{formatCurrency(sub.price)}</span><span className='text-muted-foreground'>/{sub.billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className='flex flex-col items-end'>
                          <span>{safeToday ? format(sub.renewalDate, 'MMM dd, yyyy') : ''}</span>
                          {daysUntilRenewal !== null && daysUntilRenewal >= 0 && daysUntilRenewal <= 7 && !isPaused && (
                              <span className='text-xs text-destructive flex items-center gap-1'><AlertCircle className="w-3 h-3"/>Renews in {daysUntilRenewal} days</span>
                          )}
                           {sub.autoExpiryAlert && !isPaused && (
                              <span className='text-xs text-amber-600 flex items-center gap-1'><FileWarning className="w-3 h-3"/>Alert set</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" onClick={() => handlePauseToggle(sub.id)}>
                              {isPaused ? <PlayCircle className="w-5 h-5 text-emerald-500" /> : <PauseCircle className="w-5 h-5 text-muted-foreground" />}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{isPaused ? 'Resume' : 'Pause'} Subscription</p>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
      <AddSubscriptionSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        onAddSubscription={handleAddSubscription}
      />
        {currentRenewalSub && (
            <RenewalReminderDialog
                open={renewalModalOpen}
                onOpenChange={setRenewalModalOpen}
                subscription={currentRenewalSub}
                onSnooze={() => handleSnooze(currentRenewalSub)}
                onMarkAsRenewed={() => handleMarkAsRenewed(currentRenewalSub)}
            />
        )}
    </div>
    </TooltipProvider>
  );
}
