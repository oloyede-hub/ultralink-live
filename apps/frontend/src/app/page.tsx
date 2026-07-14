'use client';

import { AppLoading } from '@/components/common/loader';
import { Card, CardTitle } from '@/components/shared/Card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import {
  SelectContent,
  SelectItem,
  Select,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { HomeIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Home() {
  const country = [
    { label: 'Ghana', value: 'ghana' },
    { label: 'Usa', value: 'usa' },
    { label: 'Nigeria', value: 'nigeria' },
    { label: 'japan', value: 'japan' },
    { label: 'China', value: 'china' },
  ];

  const [countries, setCountries] = useState<typeof country>(country);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCountries(country);
      setIsLoading(false);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) return <AppLoading />;

  return (
    <div className=" flex flex-col  font-sans dark:bg-black">
      <main className="flex  page-container flex-col justify-between py-32 px-16 dark:bg-black sm:items-start">
        This is just the start. Coming soonest
        <Button variant="primary" size="md">
          Demo
        </Button>
        <Button variant="secondary" size="xs">
          Demo
        </Button>
        <Button variant="outline" size="sm">
          Outline
        </Button>
        <Button variant="destructive" size="lg">
          Demo
        </Button>
        <Button variant="primary" size="sm" leftIcon={<HomeIcon />}>
          Home
        </Button>
        <Button variant="warning" size="md">
          Demo
        </Button>
        <Button variant="link" size="md">
          Demo
        </Button>
        <Input />
        <Input variant="success" />
        <Card className="p-3">
          <CardTitle>
            Lorem ipsum dolor sit amet consectetur adipisicing elit. Nesciunt inventore modi
            eligendi labore sit quidem? Laboriosam repudiandae quas delectus dolor nobis quod quidem
            possimus velit magni ullam, amet rem reiciendis.
          </CardTitle>
          <Input variant="destructive" leftIcon={<HomeIcon height={15} />} size="sm" />
          <Button variant="secondary" size="sm">
            Demo
          </Button>
        </Card>
        <Input variant="warning" size="lg" />
        <div className="my-5" />
        <h1>Here is select</h1>
        <Select>
          <SelectTrigger className="w-full max-w-48">
            <SelectValue placeholder="Select a Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Name of Country</SelectLabel>
              {countries.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Avatar>
          <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
          <AvatarFallback>CN</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
          <AvatarFallback>LR</AvatarFallback>
        </Avatar>
      </main>
    </div>
  );
}
