import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Home, DollarSign, Bed } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { SearchableSelect } from './ui/searchable-select';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { cities, areas, propertyTypes } from '../mockData';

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

  const bedroomOptions = [
    { value: '0', label: 'Studio' },
    { value: '1', label: '1 Bedroom' },
    { value: '2', label: '2 Bedrooms' },
    { value: '3', label: '3 Bedrooms' },
    { value: '4', label: '4 Bedrooms' },
    { value: '5', label: '5+ Bedrooms' },
  ];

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
          <TabsTrigger value="sale" className="data-[state=active]:bg-brand-400 data-[state=active]:text-white">
            Buy
          </TabsTrigger>
          <TabsTrigger value="rent" className="data-[state=active]:bg-brand-400 data-[state=active]:text-white">
            Rent
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Search Filters */}
      <div className={`grid gap-4 ${isHero ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
        {/* City */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <MapPin className="w-4 h-4 mr-1 text-brand-500" />
            City
          </label>
          <SearchableSelect
            options={cities}
            value={filters.city}
            onValueChange={(value) => setFilters({...filters, city: value, area: ''})}
            placeholder="Select city"
            searchPlaceholder="Search cities..."
            emptyMessage="No city found."
          />
        </div>

        {/* Area */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <MapPin className="w-4 h-4 mr-1 text-brand-500" />
            Area
          </label>
          <SearchableSelect
            options={filters.city ? (areas[filters.city] || []) : []}
            value={filters.area}
            onValueChange={(value) => setFilters({...filters, area: value})}
            placeholder="Select area"
            searchPlaceholder="Search areas..."
            emptyMessage="No area found."
            disabled={!filters.city}
          />
        </div>

        {/* Property Type */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <Home className="w-4 h-4 mr-1 text-brand-500" />
            Property Type
          </label>
          <SearchableSelect
            options={propertyTypes}
            value={filters.propertyType}
            onValueChange={(value) => setFilters({...filters, propertyType: value})}
            placeholder="Any type"
            searchPlaceholder="Search types..."
            emptyMessage="No type found."
          />
        </div>

        {/* Bedrooms */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <Bed className="w-4 h-4 mr-1 text-brand-500" />
            Bedrooms
          </label>
          <SearchableSelect
            options={bedroomOptions}
            value={filters.bedrooms}
            onValueChange={(value) => setFilters({...filters, bedrooms: value})}
            placeholder="Any"
            searchPlaceholder="Search..."
            emptyMessage="No option found."
          />
        </div>
      </div>

      {/* Price Range */}
      {isHero && (
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center">
              <DollarSign className="w-4 h-4 mr-1 text-brand-500" />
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
              <DollarSign className="w-4 h-4 mr-1 text-brand-500" />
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
        className={`w-full bg-brand-400 hover:bg-brand-400 text-white ${isHero ? 'mt-6 h-12 text-lg' : 'mt-4'}`}
      >
        <Search className="w-5 h-5 mr-2" />
        Search Properties
      </Button>
    </div>
  );
};

export default SearchBar;
