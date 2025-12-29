import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Home, DollarSign, Bed } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { cities, areas } from '../mockData';

const SearchBar = ({ variant = 'hero' }) => {
  const navigate = useNavigate();
  const [searchType, setSearchType] = useState('sale');
  const [filters, setFilters] = useState({
    city: '',
    area: '',
    propertyType: '',
    minPrice: '',
    maxPrice: '',
    bedrooms: ''
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    params.append('type', searchType);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    navigate(`/properties?${params.toString()}`);
  };

  const isHero = variant === 'hero';

  return (
    <div className={`${isHero ? 'bg-white rounded-2xl shadow-2xl p-6' : 'bg-white rounded-lg shadow-md p-4'}`}>
      {/* Buy/Rent Tabs */}
      <Tabs value={searchType} onValueChange={setSearchType} className="mb-4">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="sale" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            Buy
          </TabsTrigger>
          <TabsTrigger value="rent" className="data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
            Rent
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Search Filters */}
      <div className={`grid gap-4 ${isHero ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
        {/* City */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <MapPin className="w-4 h-4 mr-1 text-indigo-600" />
            City
          </label>
          <Select value={filters.city} onValueChange={(value) => setFilters({...filters, city: value, area: ''})}>
            <SelectTrigger>
              <SelectValue placeholder="Select city" />
            </SelectTrigger>
            <SelectContent>
              {cities.map((city) => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Area */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <MapPin className="w-4 h-4 mr-1 text-indigo-600" />
            Area
          </label>
          <Select 
            value={filters.area} 
            onValueChange={(value) => setFilters({...filters, area: value})}
            disabled={!filters.city}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select area" />
            </SelectTrigger>
            <SelectContent>
              {filters.city && areas[filters.city]?.map((area) => (
                <SelectItem key={area} value={area}>{area}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Property Type */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <Home className="w-4 h-4 mr-1 text-indigo-600" />
            Property Type
          </label>
          <Select value={filters.propertyType} onValueChange={(value) => setFilters({...filters, propertyType: value})}>
            <SelectTrigger>
              <SelectValue placeholder="Any type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Apartment">Apartment</SelectItem>
              <SelectItem value="Villa">Villa</SelectItem>
              <SelectItem value="Townhouse">Townhouse</SelectItem>
              <SelectItem value="Penthouse">Penthouse</SelectItem>
              <SelectItem value="Commercial">Commercial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bedrooms */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <Bed className="w-4 h-4 mr-1 text-indigo-600" />
            Bedrooms
          </label>
          <Select value={filters.bedrooms} onValueChange={(value) => setFilters({...filters, bedrooms: value})}>
            <SelectTrigger>
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Studio</SelectItem>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
              <SelectItem value="5">5+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Price Range */}
      {isHero && (
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center">
              <DollarSign className="w-4 h-4 mr-1 text-indigo-600" />
              Min Price (AED)
            </label>
            <Input
              type="number"
              placeholder="e.g., 500000"
              value={filters.minPrice}
              onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center">
              <DollarSign className="w-4 h-4 mr-1 text-indigo-600" />
              Max Price (AED)
            </label>
            <Input
              type="number"
              placeholder="e.g., 2000000"
              value={filters.maxPrice}
              onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
            />
          </div>
        </div>
      )}

      {/* Search Button */}
      <Button
        onClick={handleSearch}
        className={`w-full bg-indigo-600 hover:bg-indigo-700 text-white ${isHero ? 'mt-6 h-12 text-lg' : 'mt-4'}`}
      >
        <Search className="w-5 h-5 mr-2" />
        Search Properties
      </Button>
    </div>
  );
};

export default SearchBar;
