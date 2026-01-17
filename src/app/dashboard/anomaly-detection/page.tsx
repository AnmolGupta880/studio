'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { detectInventoryAnomalies } from '@/ai/flows/detect-inventory-anomalies';
import type { DetectInventoryAnomaliesOutput } from '@/ai/flows/detect-inventory-anomalies';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const formSchema = z.object({
  inventoryData: z
    .string()
    .min(10, { message: 'Please provide more detailed inventory data.' }),
  orderData: z
    .string()
    .min(10, { message: 'Please provide more detailed order data.' }),
  threshold: z.coerce.number().min(1).max(10),
});

const exampleInventoryData = `Product: PROD001, Date: 2023-10-20, Stock: 50
Product: PROD001, Date: 2023-10-21, Stock: 45
Product: PROD001, Date: 2023-10-22, Stock: 2
Product: PROD001, Date: 2023-10-23, Stock: 40`;

const exampleOrderData = `Order: ORD101, Product: PROD001, Qty: 5, Date: 2023-10-21
Order: ORD102, Product: PROD002, Qty: 10, Date: 2023-10-21
Order: ORD103, Product: PROD001, Qty: 43, Date: 2023-10-22
Order: ORD104, Product: PROD003, Qty: 1, Date: 2023-10-23`;

export default function AnomalyDetectionPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<DetectInventoryAnomaliesOutput | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      inventoryData: exampleInventoryData,
      orderData: exampleOrderData,
      threshold: 3,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setResult(null);
    setError(null);
    try {
      const response = await detectInventoryAnomalies(values);
      setResult(response);
    } catch (e) {
      setError('An error occurred while detecting anomalies. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Anomaly Detection</CardTitle>
          <CardDescription>
            Use AI to detect unusual inventory changes or order patterns that
            could indicate errors or potential issues.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="inventoryData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Inventory Data</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Paste historical and current inventory data..."
                        {...field}
                        rows={8}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="orderData"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order Data</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Paste historical and current order data..."
                        {...field}
                        rows={8}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="threshold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Anomaly Threshold (Standard Deviations)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Detect Anomalies
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        {isLoading && (
          <Card className="flex flex-col items-center justify-center min-h-[400px]">
            <CardContent className="text-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-lg font-semibold">Analyzing data...</p>
              <p className="text-muted-foreground">
                The AI is looking for unusual patterns. This may take a moment.
              </p>
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {result && (
          <>
            <Card>
              <CardHeader>
                <CardTitle
                  className={`font-headline flex items-center gap-2`}
                >
                  {result.anomalies.length > 0 ? (
                    <AlertTriangle className="text-destructive" />
                  ) : (
                    <CheckCircle2 className="text-green-500" />
                  )}
                  Analysis Summary
                </CardTitle>
                <CardDescription>{result.summary}</CardDescription>
              </CardHeader>
            </Card>

            {result.anomalies.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-headline">
                    Detected Anomalies
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 list-disc pl-5">
                    {result.anomalies.map((anomaly, index) => (
                      <li key={index} className="text-sm">
                        {anomaly}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
