'use client';

import * as React from 'react';
import type { Subscription } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, FileWarning, Loader2, PlusCircle, Sparkles, Wand2 } from 'lucide-react';
import { format, differenceInDays, isBefore, addMonths, addYears } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { AddSubscriptionSheet } from './add-subscription-sheet';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Image from 'next/image';
import { CategoryIcon } from './icons';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LabelList } from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { analyzeFreeTrials } from '@/lib/actions';
import { Calendar } from '@/components/ui/calendar';

export function Dashboard({ initialSubscriptions }: { initialSubscriptions: Subscription[] }) {
  const [subscriptions, setSubscriptions] = React.useState<Subscription[]>(initialSubscriptions);
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(new Date());

  const handleAddSubscription = (newSubscription: Subscription) => {
    setSubscriptions(prev => [...prev, newSubscription].sort((a, b) => a.renewalDate.getTime() - b.renewalDate.getTime()));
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

  const { monthlyTotal, yearlyTotal } = React.useMemo(() => {
    return subscriptions.reduce(
      (acc, sub) => {
        if (!sub.isFreeTrial) {
          const monthlyPrice = sub.billingCycle === 'yearly' ? sub.price / 12 : sub.price;
          acc.monthlyTotal += monthlyPrice;
        }
        return acc;
      },
      { monthlyTotal: 0, yearlyTotal: 0 }
    );
  }, [subscriptions]);
  
  const yearlyTotalCalculated = monthlyTotal * 12;

  const upcomingRenewals = React.useMemo(() => {
    const now = new Date();
    return subscriptions
      .map(sub => ({...sub, daysUntilRenewal: differenceInDays(sub.renewalDate, now)}))
      .filter(sub => sub.daysUntilRenewal <= 30 && isBefore(now, sub.renewalDate))
      .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);
  }, [subscriptions]);
  
  const expenseByCategory = React.useMemo(() => {
     const categories: Record<string, number> = { Entertainment: 0, Work: 0, Lifestyle: 0, Utilities: 0, Education: 0, Other: 0 };
     subscriptions.forEach(sub => {
       if (!sub.isFreeTrial) {
         const monthlyPrice = sub.billingCycle === 'yearly' ? sub.price / 12 : sub.price;
         categories[sub.category] = (categories[sub.category] || 0) + monthlyPrice;
       }
     });
     return Object.entries(categories).map(([name, total]) => ({ name, total })).filter(c => c.total > 0).sort((a,b) => b.total - a.total);
  }, [subscriptions]);

  const renewalDates = React.useMemo(() => {
    return subscriptions.map(sub => sub.renewalDate);
  }, [subscriptions]);

  return (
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
        <div className="grid md:grid-cols-3 gap-6">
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
        </div>

        <div className="grid md:grid-cols-5 gap-6">
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>All Subscriptions</CardTitle>
              <CardDescription>Here is a list of all your active subscriptions.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Renewal Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscriptions.map(sub => {
                    const logo = PlaceHolderImages.find(p => p.id === sub.name.toLowerCase().replace(/[\s+]/g, ''));
                    const daysUntilRenewal = differenceInDays(sub.renewalDate, new Date());
                    
                    return (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            {logo ? (
                              <Image src={logo.imageUrl} alt={logo.description} width={40} height={40} className="rounded-md" data-ai-hint={logo.imageHint} />
                            ) : (
                              <div className="w-10 h-10 bg-muted rounded-md flex items-center justify-center">
                                 <CategoryIcon category={sub.category} className="w-5 h-5 text-muted-foreground" />
                              </div>
                            )}
                            <div className='flex flex-col'>
                                <span>{sub.name}</span>
                                {sub.isFreeTrial && <Badge variant="secondary" className="w-fit mt-1">Free Trial</Badge>}
                            </div>
                          </div>
                        </TableCell>
                         <TableCell>
                           <Badge variant="outline" className="flex items-center gap-2 w-fit">
                            <CategoryIcon category={sub.category} className="w-3.5 h-3.5" />
                            {sub.category}
                           </Badge>
                         </TableCell>
                        <TableCell className="text-right">{formatCurrency(sub.price)}<span className='text-muted-foreground'>/{sub.billingCycle === 'monthly' ? 'mo' : 'yr'}</span></TableCell>
                        <TableCell className="text-right">
                          <div className='flex flex-col items-end'>
                            <span>{format(sub.renewalDate, 'MMM dd, yyyy')}</span>
                            {daysUntilRenewal >= 0 && daysUntilRenewal <= 7 && (
                                <span className='text-xs text-destructive flex items-center gap-1'><AlertCircle className="w-3 h-3"/>Renews in {daysUntilRenewal} days</span>
                            )}
                             {sub.autoExpiryAlert && (
                                <span className='text-xs text-amber-600 flex items-center gap-1'><FileWarning className="w-3 h-3"/>Alert set</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="md:col-span-2 grid gap-6">
            <Card>
               <CardContent className="p-0">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  modifiers={{ renewal: renewalDates }}
                  modifiersStyles={{
                    renewal: {
                      color: 'hsl(var(--background))',
                      backgroundColor: 'hsl(var(--foreground))',
                    },
                    today: {
                      color: 'hsl(var(--background))',
                      backgroundColor: 'hsl(var(--primary))',
                    }
                  }}
                  styles={{
                    head_cell: {
                      width: '40px',
                      textTransform: 'uppercase',
                      fontSize: '0.8rem'
                    },
                    cell: {
                      width: '40px',
                    },
                    day: {
                       width: '40px',
                       height: '40px'
                    },
                  }}
                  className="rounded-md"
                />
              </CardContent>
            </Card>
             <Card>
              <CardHeader>
                <CardTitle>Expense by Category</CardTitle>
                <CardDescription>Your monthly spending distribution.</CardDescription>
              </CardHeader>
              <CardContent>
                 {expenseByCategory.length > 0 ? (
                   <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={expenseByCategory} layout="vertical" margin={{ left: 10, right: 50 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} width={80} />
                        <Bar dataKey="total" radius={[0, 4, 4, 0]} fill="hsl(var(--primary))">
                          <LabelList 
                              dataKey="total" 
                              position="right" 
                              formatter={(value: number) => formatCurrency(value)}
                              style={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
                    <p>No expenses to display.</p>
                  </div>
                  )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <AddSubscriptionSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        onAddSubscription={handleAddSubscription}
      />
    </div>
  );
}
