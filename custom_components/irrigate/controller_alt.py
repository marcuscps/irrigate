from homeassistant.core import HomeAssistant


class Controller(IUBase):
    """Irrigatie Controller class"""

    def __init__(
        self, hass: HomeAssistant, coordinator: "IUCoordinator", controller_index: int
    ) -> None:
        # Passed parameters
        super().__init__(controller_index)
        self._hass = hass

        self._coordinator = coordinator  # Parent

        # Config parameters
        # self._enabled: bool = True
        # self._name: str = None
        # self._controller_id: str = None

        # self._preamble: timedelta = None
        # self._postamble: timedelta = None
        # self._queue_manual: bool = False
        # self._show_sequence_status: bool = True

        # Private variables
        self._initialised: bool = False
        self._finalised: bool = False

        self._zones: list[IrrigateZone] = []
        self._sequences: list[IrrigateSequence] = []

        # self._run_queue = IUZoneQueue()
        # self._switch = IUSwitch(hass, coordinator, self, None)
        # self._master_sensor: Entity = None
        # self._is_on: bool = False
        # self._sensor_update_required: bool = False
        # self._sensor_last_update: datetime = None
        # self._suspend_until: datetime = None
        # self._volume = IUVolume(hass, coordinator, self, None)
        # self._user = IUUser()
        # self._dirty: bool = True

    @property
    def controller_id(self) -> str:
        """Return the controller_id for the controller entity"""
        return self._controller_id

    @property
    def unique_id(self) -> str:
        """Return the HA unique_id for the controller entity"""
        return f"c{self.index + 1}_m"

    @property
    def entity_base(self) -> str:
        """Return the base entity_id"""
        if self._coordinator.rename_entities:
            return self._controller_id
        return self.unique_id

    @property
    def entity_id(self) -> str:
        """Return the HA entity_id for the controller. During the registion
        HA may rename the entity"""
        if self._master_sensor is not None:
            return self._master_sensor.entity_id
        return f"{BINARY_SENSOR}.{DOMAIN}_{self.entity_base}"

    @property
    def zones(self) -> "list[IUZone]":
        """Return a list of children zones"""
        return self._zones

    @property
    def sequences(self) -> "list[IUSequence]":
        """Return a list of children sequences"""
        return self._sequences

    @property
    def runs(self) -> IUZoneQueue:
        """Return the master run queue"""
        return self._run_queue

    @property
    def name(self) -> str:
        """Return the friendly name for the controller"""
        return self._name

    @property
    def is_on(self) -> bool:
        """Return if the controller is on or off"""
        return self._is_on

    @property
    def is_setup(self) -> bool:
        """Indicate if the controller is setup and ready to go"""
        return self._is_setup()

    @property
    def is_enabled(self) -> bool:
        """Return true if this controller is enabled and not suspended"""
        return self._enabled and self._suspend_until is None

    @property
    def enabled(self) -> bool:
        """Return true is this controller is enabled"""
        return self._enabled

    @enabled.setter
    def enabled(self, value: bool) -> None:
        """Enable/disable this controller"""
        if value != self._enabled:
            self._enabled = value
            self._dirty = True
            self.request_update(True)

    @property
    def suspended(self) -> datetime:
        """Return the suspend date"""
        return self._suspend_until

    @suspended.setter
    def suspended(self, value: datetime) -> None:
        """Set the suspend date for this controller"""
        if value != self._suspend_until:
            self._suspend_until = value
            self._dirty = True
            self.request_update(True)

    @property
    def master_sensor(self) -> Entity:
        """Return the associated HA entity"""
        return self._master_sensor

    @master_sensor.setter
    def master_sensor(self, value: Entity) -> None:
        self._master_sensor = value

    @property
    def preamble(self) -> timedelta:
        """Return the preamble time for the controller"""
        return self._preamble

    @property
    def postamble(self) -> timedelta:
        """Return the postamble time for the controller"""
        return self._postamble

    @property
    def queue_manual(self) -> bool:
        """Return if manual runs should be queue"""
        return self._queue_manual

    @property
    def show_sequence_status(self) -> bool:
        """Return is sequence_status attribute should be shown"""
        return self._show_sequence_status

    @property
    def status(self) -> str:
        """Return the state of the controller"""
        return self._status()

    @property
    def is_paused(self) -> bool:
        """Returns True if the controller is running a sequence. The
        controller may be off because of a delay between sequence zones"""
        return self._run_queue.in_sequence

    @property
    def icon(self) -> str:
        """Return the icon to use in the frontend."""
        if self.enabled:
            if self.suspended is None:
                if self.is_on:
                    return ICON_CONTROLLER_ON
                if self.is_paused:
                    return ICON_CONTROLLER_DELAY
                return ICON_CONTROLLER_OFF
            return ICON_SUSPENDED
        return ICON_DISABLED

    @property
    def user(self) -> dict:
        """Return the arbitrary user information"""
        return self._user

    @property
    def volume(self) -> IUVolume:
        """Return the volume for this zone"""
        return self._volume

    def _status(self) -> str:
        """Return status of the controller"""
        if self._initialised:
            if self.enabled:
                if self.suspended is None:
                    if self._is_on:
                        return STATE_ON
                    if self._run_queue.in_sequence:
                        return STATUS_DELAY
                    return STATE_OFF
                return STATUS_SUSPENDED
            return STATUS_DISABLED
        return STATUS_INITIALISING

    def _is_setup(self) -> bool:
        self._initialised = self._master_sensor is not None

        if self._initialised:
            for zone in self._zones:
                self._initialised = self._initialised and zone.is_setup
            for sequence in self._sequences:
                self._initialised = self._initialised and sequence.is_setup
        return self._initialised

    def add_zone(self, zone: IUZone) -> IUZone:
        """Add a new zone to the controller"""
        self._zones.append(zone)
        return zone

    def get_zone(self, index: int) -> IUZone:
        """Return the zone by index"""
        if index is not None and 0 <= index < len(self._zones):
            return self._zones[index]
        return None

    def find_add_zone(
        self, coordinator: "IUCoordinator", controller: "IUController", index: int
    ) -> IUZone:
        """Locate and create if required the zone object"""
        if index >= len(self._zones):
            return self.add_zone(IUZone(self._hass, coordinator, controller, index))
        return self._zones[index]

    def add_sequence(self, sequence: IUSequence) -> IUSequence:
        """Add a new sequence to the controller"""
        self._sequences.append(sequence)
        return sequence

    def get_sequence(self, index: int) -> IUSequence:
        """Locate the sequence by index"""
        if index is not None and 0 <= index < len(self._sequences):
            return self._sequences[index]
        return None

    def find_add_sequence(self, index: int) -> IUSequence:
        """Locate and create if required a sequence"""
        if index >= len(self._sequences):
            return self.add_sequence(
                IUSequence(self._hass, self._coordinator, self, index)
            )
        return self._sequences[index]

    def find_zone_by_zone_id(self, zone_id: str) -> IUZone:
        """Find the real zone from a zone_id"""
        for zone in self._zones:
            if zone.zone_id == zone_id:
                return zone
        return None

    def find_sequence_by_id(self, sequence_id: str) -> IUSequence:
        """Find the sequence from the sequence_id"""
        for sequence in self._sequences:
            if sequence.sequence_id == sequence_id:
                return sequence
        return None

    def clear(self) -> None:
        """Clear out the controller"""
        # Don't clear zones
        # self._zones.clear()
        self.clear_zones(None)

    def clear_zones(self, zones: list[IUZone]) -> None:
        """Clear out the specified zone run queues"""
        if zones is None:
            self.runs.clear_all()
            for sequence in self._sequences:
                sequence.runs.clear_all()
            for zone in self._zones:
                zone.runs.clear_all()
        else:
            for run in self.runs:
                if run.zone in zones:
                    self.runs.remove(run)
            for sequence in self._sequences:
                for zone in sequence.zone_list():
                    if zone in zones:
                        sequence.runs.clear_all()
            for zone in zones:
                zone.runs.clear_all()

    def clear_zone_runs(self, zone: IUZone) -> None:
        """Clear out zone run queues"""
        zone.runs.clear_runs()
        for sequence in self._sequences:
            if zone in sequence.zone_list():
                sequence.runs.clear_runs()

    def load(self, config: OrderedDict) -> "IUController":
        """Load config data for the controller"""
        self.clear()
        self._enabled = config.get(CONF_ENABLED, self._enabled)
        self._name = config.get(CONF_NAME, f"Controller {self.index + 1}")
        self._controller_id = config.get(CONF_CONTROLLER_ID, str(self.index + 1))
        self._preamble = wash_td(config.get(CONF_PREAMBLE))
        self._postamble = wash_td(config.get(CONF_POSTAMBLE))
        self._queue_manual = config.get(CONF_QUEUE_MANUAL, self._queue_manual)
        self._show_sequence_status = config.get(
            CONF_SHOW_SEQUENCE_STATUS, self._show_sequence_status
        )
        all_zones = config.get(CONF_ALL_ZONES_CONFIG)
        zidx: int = 0
        for zidx, zone_config in enumerate(config[CONF_ZONES]):
            self.find_add_zone(self._coordinator, self, zidx).load(
                zone_config, all_zones
            )
        while zidx < len(self._zones) - 1:
            self._zones.pop().finalise(True)

        if CONF_SEQUENCES in config:
            qidx: int = 0
            for qidx, sequence_config in enumerate(config[CONF_SEQUENCES]):
                self.find_add_sequence(qidx).load(sequence_config)
            while qidx < len(self._sequences) - 1:
                self._sequences.pop()
        else:
            self._sequences.clear()

        self._switch.load(config, None)
        self._volume.load(config, None)
        self._user.load(config, None)
        self._dirty = True
        return self

    def finalise(self, turn_off: bool) -> None:
        """Shutdown this controller"""
        if not self._finalised:
            for zone in self._zones:
                zone.finalise(turn_off)
            if turn_off and self._is_on:
                self.call_switch(False)
            self.clear()
            self._finalised = True

    def as_dict(self, extended=False) -> OrderedDict:
        """Return this controller as a dict"""
        result = OrderedDict()
        result[CONF_INDEX] = self._index
        result[CONF_NAME] = self._name
        result[CONF_ENABLED] = self._enabled
        result[ATTR_SUSPENDED] = self.suspended
        result[CONF_ZONES] = [zone.as_dict(extended) for zone in self._zones]
        result[CONF_SEQUENCES] = [seq.as_dict(extended) for seq in self._sequences]
        result[CONF_STATE] = STATE_ON if self.is_on else STATE_OFF
        if extended:
            result[CONF_CONTROLLER_ID] = self._controller_id
            result[CONF_ENTITY_BASE] = self.entity_base
            result[CONF_ICON] = self.icon
            result[ATTR_STATUS] = self.status
        return result

    def sequence_runs(self) -> list[IUSequenceRun]:
        """Gather all the sequence runs"""
        result: list[IUSequenceRun] = []
        for sequence in self._sequences:
            for run in sequence.runs:
                result.append(run)
        return result

    def up_next(self) -> dict[IUSequence, IUSequenceRun]:
        """Return a list of sequences and their next start times filtered"""
        sequences: dict[IUSequence, IUSequenceRun] = {}
        for run in self.sequence_runs():
            if not run.expired:
                sample = sequences.get(run.sequence)
                if sample is None or run.start_time < sample.start_time:
                    sequences[run.sequence] = run
        return sequences

    def sequence_status(self, include_expired=False) -> list[dict]:
        """Return the sequence status or run information"""
        result: list[dict] = []
        runs = self.up_next()
        for sequence in self._sequences:
            run = runs.get(sequence)
            if run is not None:
                result.append(run.as_dict(include_expired))
            else:
                result.append(IUSequenceRun.skeleton(sequence))
        return result

    def muster_sequence(
        self,
        stime: datetime,
        earliest: datetime,
        sequence: IUSequence,
        schedule: IUSchedule,
        total_time: timedelta = None,
    ) -> IURQStatus:
        # pylint: disable=too-many-locals, too-many-statements
        # pylint: disable=too-many-arguments, too-many-positional-arguments
        """Muster the sequences for the controller"""

        def init_run_time(
            stime: datetime,
            sequence: IUSequence,
            schedule: IUSchedule,
            zone: IUZone,
            total_duration: timedelta,
        ) -> datetime:
            def is_running(sequence: IUSequence, schedule: IUSchedule) -> bool:
                """Return True is this sequence & schedule is currently running"""
                for srn in sequence.runs:
                    if srn.schedule == schedule and srn.running:
                        return True
                return False

            def find_last_run(sequence: IUSequence, schedule: IUSchedule) -> IURun:
                result: IUSequenceRun = None
                next_time: datetime = None
                for sqr in sequence.runs:
                    if sqr.schedule == schedule:
                        for run in sqr.runs:
                            if next_time is None or run.end_time > next_time:
                                next_time = run.start_time
                                result = run
                return result

            if schedule is not None:
                last_run = find_last_run(sequence, schedule)
                if last_run is not None:
                    next_time = last_run.sequence_run.end_time
                else:
                    next_time = stime
                next_run = schedule.get_next_run(
                    next_time,
                    zone.runs.last_time(stime),
                    total_duration,
                    is_running(sequence, schedule),
                )
            else:
                next_run = stime
            return next_run

        status = IURQStatus(0)
        sequence_run = IUSequenceRun(self._coordinator, self, sequence, schedule)
        total_time = sequence_run.calc_total_time(total_time)
        duration_factor = sequence.duration_factor(total_time, sequence_run)

        total_time = sequence_run.build(duration_factor)
        if total_time > TD_ZERO:
            start_time = init_run_time(
                earliest, sequence, schedule, sequence_run.first_zone(), total_time
            )
            if start_time is not None:
                sequence_run.allocate_runs(stime, start_time)
                sequence.runs.add(sequence_run)
                status |= IURQStatus.EXTENDED
        return status

    def muster(self, stime: datetime, force: bool) -> IURQStatus:
        """Calculate run times for this controller. This is where most of the hard yakka
        is done."""
        # pylint: disable=too-many-branches
        status = IURQStatus(0)

        if self._dirty or force:
            self.clear_zones(None)
            status |= IURQStatus.CLEARED
        else:
            for zone in self._zones:
                zone.runs.update_run_status(stime)
            self._run_queue.update_run_status(stime)

        if self._suspend_until is not None and stime >= self._suspend_until:
            self._suspend_until = None
            status |= IURQStatus.CHANGED

        self._switch.muster(stime)

        zone_status = IURQStatus(0)

        # Handle initialisation
        for zone in self._zones:
            zone_status |= zone.muster(stime)

        for sequence in self._sequences:
            sms = sequence.muster(stime)
            if not sms.is_empty():
                sequence.runs.clear_runs()
                zone_status |= sms

        # Process sequence schedules
        for sequence in self._sequences:
            if sequence.is_enabled:
                for schedule in sequence.schedules:
                    if not schedule.enabled:
                        continue
                    while not self.muster_sequence(
                        stime, stime, sequence, schedule, None
                    ).is_empty():
                        zone_status |= IURQStatus.EXTENDED

        # Process zone schedules
        for zone in self._zones:
            if zone.is_enabled:
                zone_status |= zone.muster_schedules(stime)

        # Post processing
        for sequence in self._sequences:
            sst = sequence.runs.update_queue(stime)
            if sst.has_any(IURQStatus.UPDATED):
                sequence.request_update()
            zone_status |= sst

        for zone in self._zones:
            zts = zone.runs.update_queue()
            if zts.has_any(IURQStatus.CANCELED | IURQStatus.UPDATED):
                zone.request_update()
            zone_status |= zts

        if zone_status.has_any(
            IURQStatus.CLEARED
            | IURQStatus.EXTENDED
            | IURQStatus.SORTED
            | IURQStatus.CANCELED
            | IURQStatus.CHANGED
        ):
            status |= self._run_queue.rebuild_schedule(
                stime, self._zones, self._preamble, self._postamble
            )
        status |= self._run_queue.update_queue()

        # Purge expired runs
        for sequence in self._sequences:
            if sequence.runs.remove_expired(stime, self._postamble):
                zone_status |= IURQStatus.REDUCED
        for zone in self._zones:
            if zone.runs.remove_expired(stime, self._postamble):
                status |= IURQStatus.REDUCED

        if not status.is_empty():
            self.request_update(False)

        self._dirty = False
        return status | zone_status

    def check_run(self, stime: datetime) -> bool:
        """Check the run status and update sensors. Return flag
        if anything has changed."""
        # pylint: disable=too-many-branches
        for sequence in self._sequences:
            sequence.check_run(stime, self.is_enabled)

        zones_changed: list[int] = []

        run = self._run_queue.current_run
        is_enabled = self.is_enabled or (run is not None and run.is_manual())
        is_running = is_enabled and run is not None
        state_changed = is_running ^ self._is_on

        # Gather zones that have changed status
        for zone in self._zones:
            if zone.check_run(is_enabled):
                zones_changed.append(zone.index)

        # Handle off zones before master
        for zone in (self._zones[i] for i in zones_changed):
            if not zone.is_on:
                zone.volume.end_record(stime)
                zone.call_switch(zone.is_on, stime)

        # Check if master has changed and update
        if state_changed:
            self._is_on = not self._is_on
            self.request_update(False)
            self.call_switch(self._is_on, stime)
            if self._is_on:
                self._volume.start_record(stime)
            else:
                self._volume.end_record(stime)
        if self._run_queue.check_last_run():
            self._coordinator.notify_valve(
                3, stime, True, self._switch.switch_entity_id, self, None
            )

        # Handle on zones after master
        for zone in (self._zones[i] for i in zones_changed):
            if zone.is_on:
                zone.call_switch(zone.is_on, stime)
                zone.volume.start_record(stime)
        for zone in self._zones:
            if zone.runs.check_last_run():
                self._coordinator.notify_valve(
                    3, stime, True, zone.switch.switch_entity_id, self, zone
                )

        return state_changed

    def check_links(self) -> bool:
        """Check inter object links"""
        # pylint: disable=too-many-branches
        result = True
        zone_ids = set()
        sequence_ids = set()
        for zone in self._zones:
            if zone.zone_id in zone_ids:
                self._coordinator.logger.log_duplicate_id(self, zone, None, None)
                result = False
            else:
                zone_ids.add(zone.zone_id)

        for sequence in self._sequences:
            if sequence.sequence_id in sequence_ids:
                self._coordinator.logger.log_duplicate_id(self, None, sequence, None)
                result = False
            else:
                sequence_ids.add(sequence.sequence_id)
            for sequence_zone in sequence.zones:
                for zone_id in sequence_zone.zone_ids:
                    if zone_id not in zone_ids:
                        self._coordinator.logger.log_orphan_id(
                            self, sequence, sequence_zone, zone_id
                        )
                        result = False

        return result

    def request_update(self, deep: bool) -> None:
        """Flag the sensor needs an update. The actual update is done
        in update_sensor"""
        self._sensor_update_required = True
        if deep:
            for zone in self._zones:
                zone.request_update()

            for sequence in self._sequences:
                sequence.request_update()

    def update_sensor(self, stime: datetime) -> None:
        """Lazy sensor updater."""
        self._run_queue.update_sensor(stime)

        for zone in self._zones:
            zone.update_sensor(stime, False)

        for sequence in self._sequences:
            sequence.update_sensor(stime, False)

        if self._master_sensor is not None:
            do_update: bool = self._sensor_update_required

            # If we are running then update sensor according to refresh_interval
            if self._run_queue.current_run is not None:
                do_update = (
                    do_update
                    or self._sensor_last_update is None
                    or stime - self._sensor_last_update
                    >= self._coordinator.refresh_interval
                )

            if do_update:
                self._master_sensor.schedule_update_ha_state()
                self._sensor_update_required = False
                self._sensor_last_update = stime

        for zone in self._zones:
            zone.update_sensor(stime, True)

        for sequence in self._sequences:
            sequence.update_sensor(stime, True)

    def next_awakening(self) -> datetime:
        """Return the next event time"""
        dmin = IUDTMin(
            self._suspend_until,
            self._run_queue.next_event(),
            self._switch.next_event(),
            (zone.next_awakening() for zone in self._zones),
            (seq.next_awakening() for seq in self._sequences),
        )
        if self._is_on and self._sensor_last_update is not None:
            dmin.record(self._sensor_last_update + self._coordinator.refresh_interval)
        return dmin.min

    def check_switch(self, resync: bool, stime: datetime) -> list[str]:
        """Check the linked entity is in sync"""
        result = self._switch.check_switch(stime, resync, True)
        for zone in self._zones:
            result.extend(zone.check_switch(resync, stime))

        return result

    def call_switch(self, state: bool, stime: datetime = None) -> None:
        """Update the linked entity if enabled"""
        self._switch.call_switch(state, stime)
        self._coordinator.status_changed(stime, self, None, state)

    def decode_sequence_id(
        self, stime: datetime, sequences: list | None
    ) -> list[int] | None:
        """Convert supplied 1's based id into a list of sequence
        indexes and validate"""
        if sequences is None:
            return None
        result: list[int] = []
        if sequences == [0]:
            result.extend(s.index for s in self._sequences)
        else:
            for idx in sequences:
                if isinstance(idx, int):
                    sequence = self.get_sequence(idx - 1)
                else:
                    sequence = self.find_sequence_by_id(idx)
                if sequence is not None:
                    result.append(sequence.index)
                else:
                    self._coordinator.logger.log_invalid_sequence(stime, self, idx)
        return result

    def decode_zone_id(self, stime: datetime, zones: list | None) -> list[int] | None:
        """Covert supplied 1's based id or zone_id into a list of indexes
        and validate"""
        if zones is None:
            return None
        result: list[int] = []
        if zones == [0]:
            result.extend(z.index for z in self._zones)
        else:
            for idx in zones:
                if isinstance(idx, int):
                    zone = self.get_zone(idx - 1)
                else:
                    zone = self.find_zone_by_zone_id(idx)
                if zone is not None:
                    result.append(zone.index)
                else:
                    self._coordinator.logger.log_invalid_zone(stime, self, idx)
        return result

    def manual_run_start(
        self, stime: datetime, delay: timedelta, queue: bool
    ) -> datetime:
        """Determine the next available start time for a manual run"""
        nst = wash_dt(stime)
        if not self._is_on:
            nst += granularity_time()
        if self.preamble is not None and self.preamble > TD_ZERO and not self.is_on:
            nst += self.preamble
        if queue:
            end_times: list[datetime] = []
            for zone in self._zones:
                end_times.extend(run.end_time for run in zone.runs if run.is_manual())
            if len(end_times) > 0:
                nst = max(end_times) + delay
        return nst

    def service_edt(
        self, data: MappingProxyType, stime: datetime, service: str
    ) -> bool:
        """Handler for enable/disable/toggle service call"""
        # pylint: disable=too-many-branches, too-many-nested-blocks
        changed = False
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is None:
            new_state = s2b(self.enabled, service)
            if self.enabled != new_state:
                self.enabled = new_state
                changed = True
        else:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_edt(data, stime, service)
            if changed:
                self.request_update(True)
        return changed

    def service_suspend(self, data: MappingProxyType, stime: datetime) -> bool:
        """Handler for the suspend service call"""
        # pylint: disable=too-many-nested-blocks
        changed = False
        suspend_time = suspend_until_date(data, stime)
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is None:
            if suspend_time != self._suspend_until:
                self.suspended = suspend_time
                changed = True
        else:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_suspend(data, stime)
            if changed:
                self.request_update(True)
        return changed

    def service_adjust_time(self, data: MappingProxyType, stime: datetime) -> bool:
        """Handler for the adjust_time service call"""
        # pylint: disable=too-many-nested-blocks
        changed = False
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is None:
            zone_list = self.decode_zone_id(stime, data.get(CONF_ZONES))
            for zone in self._zones:
                if zone_list is None or zone.index in zone_list:
                    if zone.service_adjust_time(data, stime):
                        self.clear_zone_runs(zone)
                        changed = True
        else:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_adjust_time(data, stime)
            if changed:
                self.request_update(True)
        return changed

    def service_manual_run(self, data: MappingProxyType, stime: datetime) -> None:
        """Handler for the manual_run service call"""
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is None:
            zone_list = self.decode_zone_id(stime, data.get(CONF_ZONES, None))
            for zone in self._zones:
                if zone_list is None or zone.index in zone_list:
                    zone.service_manual_run(data, stime)
        else:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                sequence.service_manual_run(data, stime)

    def service_cancel(self, data: MappingProxyType, stime: datetime) -> bool:
        """Handler for the cancel service call"""
        changed = False
        zone_list: list[int] = data.get(CONF_ZONES, None)
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is None:
            for zone in self._zones:
                if zone_list is None or zone.index + 1 in zone_list:
                    zone.service_cancel(data, stime)
                    changed = True
        else:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_cancel(data, stime)
            if changed:
                self.request_update(True)
        return changed

    def service_pause(self, data: MappingProxyType, stime: datetime) -> bool:
        """Handler for the pause service call"""
        changed = False
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is not None:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_pause(data, stime)
        return changed

    def service_resume(self, data: MappingProxyType, stime: datetime) -> bool:
        """Handler for the resume service call"""
        changed = False
        sequence_list = self.decode_sequence_id(stime, data.get(CONF_SEQUENCE_ID))
        if sequence_list is not None:
            for sequence in (self.get_sequence(sqid) for sqid in sequence_list):
                changed |= sequence.service_resume(data, stime)
        return changed
