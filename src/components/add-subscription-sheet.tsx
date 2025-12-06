'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { CalendarIcon, PlusCircle, Trash2 } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Checkbox } from './ui/checkbox';
import type { Subscription, SubscriptionPlan } from '@/lib/types';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { useState } from 'react';

const planSchema = z.object({
  name: z.string().min(1, { message: "Plan name is required."}),
  price: z.coerce.number().min(0, { message: 'Price must be a positive number.' }),
});

const formSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  plans: z.array(planSchema).min(1, { message: 'At least one plan is required.'}),
  selectedPlan: z.string().optional(),
  billingCycle: z.enum(['monthly', 'yearly']),
  renewalDate: z.date(),
  paymentMethod: z.string().min(2, { message: 'Payment method is required.' }),
  category: z.enum(['Entertainment', 'Work', 'Lifestyle', 'Utilities', 'Education', 'Other']),
  usage: z.enum(['most', 'minimal', 'least']).optional(),
  isFreeTrial: z.boolean().default(false),
});

type AddSubscriptionSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddSubscription: (subscription: Omit<Subscription, 'id' | 'status'>) => void;
};

export function AddSubscriptionSheet({
  open,
  onOpenChange,
  onAddSubscription,
}: AddSubscriptionSheetProps) {
  const [plans, setPlans] = useState([{ name: 'Default', price: 0 }]);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      plans: [{ name: 'Default', price: 0 }],
      billingCycle: 'monthly',
      renewalDate: new Date(),
      paymentMethod: '',
      category: 'Other',
      isFreeTrial: false,
    },
  });

  const handleAddPlan = () => {
    const currentPlans = form.getValues('plans');
    form.setValue('plans', [...currentPlans, { name: '', price: 0 }]);
  };

  const handleRemovePlan = (index: number) => {
    const currentPlans = form.getValues('plans');
    form.setValue('plans', currentPlans.filter((_, i) => i !== index));
  };


  function onSubmit(values: z.infer<typeof formSchema>) {
    const selectedPlanName = values.selectedPlan || values.plans[0].name;
    const selectedPlan = values.plans.find(p => p.name === selectedPlanName);
    
    onAddSubscription({ 
        id: crypto.randomUUID(), 
        ...values,
        price: selectedPlan?.price || 0,
        selectedPlan: selectedPlanName,
    });
    onOpenChange(false);
    form.reset();
  }

  const watchedPlans = form.watch('plans');

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Add a New Subscription</SheetTitle>
          <SheetDescription>
            Enter the details of your subscription to start tracking.
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Netflix" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div>
              <FormLabel>Pricing Plans</FormLabel>
              <div className="space-y-2 mt-2">
              {watchedPlans.map((plan, index) => (
                <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                    <FormField
                        control={form.control}
                        name={`plans.${index}.name`}
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input placeholder="Plan name (e.g. Personal)" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name={`plans.${index}.price`}
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input type="number" placeholder="e.g., 15.99" {...field} />
                                </FormControl>
                                 <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemovePlan(index)}
                        disabled={watchedPlans.length <= 1}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
              ))}
              </div>
               <Button type="button" variant="outline" size="sm" onClick={handleAddPlan} className="mt-2">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Plan
              </Button>
            </div>
            
            {watchedPlans && watchedPlans.length > 1 && (
                <FormField
                control={form.control}
                name="selectedPlan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default Plan</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select the default plan" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {watchedPlans.map((plan) => (
                          <SelectItem key={plan.name} value={plan.name}>{plan.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="billingCycle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cycle</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a cycle" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="renewalDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Next Renewal Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Entertainment">Entertainment</SelectItem>
                      <SelectItem value="Work">Work</SelectItem>
                      <SelectItem value="Lifestyle">Lifestyle</SelectItem>
                      <SelectItem value="Utilities">Utilities</SelectItem>
                      <SelectItem value="Education">Education</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="usage"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Usage Level</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex space-x-2"
                    >
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="most" />
                        </FormControl>
                        <FormLabel className="font-normal">Most</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="minimal" />
                        </FormControl>
                        <FormLabel className="font-normal">Minimal</FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="least" />
                        </FormControl>
                        <FormLabel className="font-normal">Least</FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Method</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Credit Card **** 1234" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="isFreeTrial"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Free Trial
                    </FormLabel>
                    <FormDescription>
                      Check this if the subscription is currently in a free trial period.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            <div className="flex justify-end pt-4">
              <Button type="submit">
                <PlusCircle className="mr-2 h-4 w-4" /> Add Subscription
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
