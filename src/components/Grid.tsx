import { motion } from 'framer-motion';
import { Cell, Player } from '../lib/types';
import { Crown, User, Star, TreePine, Wheat, Sprout, TreeDeciduous } from 'lucide-react';

interface GridProps {
    grid: Cell[][];
    players: Player[];
    onCellClick: (x: number, y: number) => void;
    canClick: boolean;
}

export function Grid({ grid, players, onCellClick, canClick }: GridProps) {
    return (
        <div className="bg-gradient-to-b from-stone-800 to-stone-900 p-3 rounded-xl shadow-2xl border border-stone-700/50">
            {/* Map Container with subtle texture */}
            <div
                className="relative rounded-lg overflow-hidden"
                style={{
                    background: 'linear-gradient(135deg, #1c1917 0%, #292524 50%, #1c1917 100%)'
                }}
            >
                <div
                    className="grid gap-[2px] p-1"
                    style={{ gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))` }}
                >
                    {grid.flat().map((cell) => {
                        const owner = cell.ownerId ? players.find(p => p.id === cell.ownerId) : null;

                        return (
                            <CellView
                                key={`${cell.x}-${cell.y}`}
                                cell={cell}
                                owner={owner}
                                onClick={() => canClick && !cell.ownerId && !cell.isRiver && onCellClick(cell.x, cell.y)}
                                canClick={canClick && !cell.ownerId && !cell.isRiver}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Compact Legend */}
            <div className="flex justify-center gap-4 mt-3 text-[10px] text-stone-500 uppercase tracking-wider">
                <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 bg-gradient-to-b from-sky-400 to-blue-600 rounded-sm shadow-inner"></div>
                    <span>River</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 bg-gradient-to-br from-amber-400 to-yellow-600 rounded-sm flex items-center justify-center">
                        <Wheat size={10} className="text-amber-900" />
                    </div>
                    <span>Prime</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 bg-gradient-to-br from-emerald-500 to-green-700 rounded-sm flex items-center justify-center">
                        <TreeDeciduous size={10} className="text-green-900" />
                    </div>
                    <span>Good</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 bg-gradient-to-br from-stone-500 to-stone-700 rounded-sm flex items-center justify-center">
                        <Sprout size={9} className="text-stone-400" />
                    </div>
                    <span>Poor</span>
                </div>
            </div>
        </div>
    );
}

function CellView({ cell, owner, onClick, canClick }: {
    cell: Cell;
    owner: Player | null | undefined;
    onClick: () => void;
    canClick: boolean;
}) {
    // Terrain styling based on land value
    const getTerrainStyle = () => {
        if (cell.isRiver) {
            return {
                bg: 'bg-gradient-to-b from-sky-400 via-blue-500 to-blue-700',
                shadow: 'shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),inset_0_-2px_4px_rgba(0,0,0,0.3)]',
                icon: null,
                animation: true
            };
        }

        switch (cell.value) {
            case 6: // Prime riverside
                return {
                    bg: 'bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500',
                    shadow: 'shadow-[inset_0_1px_2px_rgba(255,255,255,0.4)]',
                    icon: <Wheat size={11} className="text-amber-700" strokeWidth={2.5} />,
                    animation: false
                };
            case 5: // Great
                return {
                    bg: 'bg-gradient-to-br from-emerald-400 via-green-500 to-emerald-600',
                    shadow: 'shadow-[inset_0_1px_2px_rgba(255,255,255,0.3)]',
                    icon: <TreeDeciduous size={11} className="text-green-800" strokeWidth={2} />,
                    animation: false
                };
            case 4: // Good
                return {
                    bg: 'bg-gradient-to-br from-green-500 via-green-600 to-green-700',
                    shadow: 'shadow-[inset_0_1px_2px_rgba(255,255,255,0.2)]',
                    icon: <TreePine size={10} className="text-green-900" strokeWidth={2} />,
                    animation: false
                };
            case 3: // Okay
                return {
                    bg: 'bg-gradient-to-br from-lime-600 via-green-700 to-stone-600',
                    shadow: '',
                    icon: <Sprout size={9} className="text-stone-300" strokeWidth={2} />,
                    animation: false
                };
            case 2: // Poor
                return {
                    bg: 'bg-gradient-to-br from-stone-500 via-stone-600 to-stone-700',
                    shadow: '',
                    icon: <Sprout size={8} className="text-stone-400" strokeWidth={1.5} />,
                    animation: false
                };
            default: // Marginal
                return {
                    bg: 'bg-gradient-to-br from-stone-600 via-stone-700 to-stone-800',
                    shadow: '',
                    icon: null,
                    animation: false
                };
        }
    };

    const terrain = getTerrainStyle();

    // Owner overlay color (semi-transparent to show terrain underneath)
    const getOwnerOverlay = () => {
        if (!owner) return null;

        const colorMap: Record<string, string> = {
            'bg-red-600': 'from-red-600/80 to-red-800/80',
            'bg-orange-500': 'from-orange-500/80 to-orange-700/80',
            'bg-yellow-400': 'from-yellow-500/80 to-amber-600/80',
            'bg-green-500': 'from-green-500/80 to-green-700/80',
            'bg-purple-500': 'from-purple-500/80 to-purple-700/80',
            'bg-blue-600': 'from-blue-600/80 to-blue-800/80',
        };

        return colorMap[owner.color] || 'from-gray-600/80 to-gray-800/80';
    };

    const ownerOverlay = getOwnerOverlay();

    return (
        <motion.div
            layout
            whileHover={canClick ? {
                scale: 1.08,
                zIndex: 20,
                boxShadow: '0 0 12px rgba(251, 191, 36, 0.6)'
            } : {}}
            whileTap={canClick ? { scale: 0.95 } : {}}
            onClick={onClick}
            className={`
                aspect-square rounded-[3px] flex items-center justify-center
                relative overflow-hidden
                ${canClick ? 'cursor-pointer' : 'cursor-default'}
                ${terrain.bg} ${terrain.shadow}
                ${terrain.animation ? '' : ''}
                transition-all duration-150
            `}
            style={{
                boxShadow: owner
                    ? 'inset 0 0 0 1px rgba(255,255,255,0.2), 0 1px 2px rgba(0,0,0,0.3)'
                    : 'inset 0 0 0 1px rgba(255,255,255,0.1), 0 1px 2px rgba(0,0,0,0.2)'
            }}
        >
            {/* River animation overlay */}
            {cell.isRiver && (
                <div className="absolute inset-0 opacity-30">
                    <motion.div
                        animate={{
                            backgroundPosition: ['0% 0%', '100% 100%']
                        }}
                        transition={{
                            duration: 3,
                            repeat: Infinity,
                            ease: 'linear'
                        }}
                        className="w-full h-full"
                        style={{
                            background: 'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(255,255,255,0.3) 2px, rgba(255,255,255,0.3) 4px)',
                            backgroundSize: '8px 8px'
                        }}
                    />
                </div>
            )}

            {/* Owner color overlay */}
            {ownerOverlay && (
                <div className={`absolute inset-0 bg-gradient-to-br ${ownerOverlay}`} />
            )}

            {/* Terrain icon (only show if no owner) */}
            {!owner && terrain.icon && (
                <div className="relative z-10 opacity-70">
                    {terrain.icon}
                </div>
            )}

            {/* Owner Icon / Portrait */}
            {owner && (
                <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', damping: 12 }}
                    className="relative z-10"
                >
                    {owner.isHuman ? (
                        <Star size={14} fill="currentColor" className="text-yellow-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                    ) : owner.role === 'planter' && owner.avatarIndex !== undefined ? (
                        // Show portrait from 4x4 sprite grid - fills most of the cell
                        <div
                            className="w-7 h-7 rounded-sm border border-white/30 shadow-lg overflow-hidden"
                            style={{
                                backgroundImage: 'url(/images/Gemini_Generated_Image_pet7zwpet7zwpet7.png)',
                                backgroundSize: '400% 400%',
                                backgroundPosition: `${(owner.avatarIndex % 4) * 33.33}% ${Math.floor(owner.avatarIndex / 4) * 33.33}%`,
                            }}
                        />
                    ) : owner.role === 'planter' ? (
                        <Crown size={12} className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                    ) : (
                        <User size={10} className="text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
                    )}
                </motion.div>
            )}

            {/* Purchasable indicator pulse */}
            {canClick && (
                <motion.div
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute inset-0 border-2 border-amber-400/50 rounded-[3px]"
                />
            )}

            {/* Hover Tooltip */}
            {(canClick || owner) && (
                <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity pointer-events-none z-30">
                    <div className="absolute -top-7 left-1/2 transform -translate-x-1/2 bg-black/95 text-white px-2 py-0.5 rounded text-[9px] whitespace-nowrap shadow-lg border border-stone-700">
                        {owner ? (
                            <span className="font-medium">{owner.name}</span>
                        ) : (
                            <span>{cell.acres} acres • £{(cell.value * cell.acres / 10).toFixed(1)}</span>
                        )}
                    </div>
                </div>
            )}
        </motion.div>
    );
}
