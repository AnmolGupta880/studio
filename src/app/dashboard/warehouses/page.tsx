import { MoreHorizontal, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { warehouses } from '@/lib/data';

export default function WarehousesPage() {
  return (
    <div className="grid gap-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold font-headline">Warehouses</h1>
          <p className="text-muted-foreground">
            Manage your warehouses and their inventory.
          </p>
        </div>
        <Button>Create Warehouse</Button>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {warehouses.map((warehouse) => (
          <Card key={warehouse.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="font-headline">{warehouse.name}</CardTitle>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button aria-haspopup="true" size="icon" variant="ghost">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem>Edit</DropdownMenuItem>
                    <DropdownMenuItem>Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardDescription>{warehouse.location}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                <Package className="h-4 w-4" />
                <span>
                  {warehouse.stockCount} / {warehouse.capacity} items
                </span>
              </div>
              <Progress
                value={(warehouse.stockCount / warehouse.capacity) * 100}
              />
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full">
                View Inventory
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
