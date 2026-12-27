"""TODO."""

from homeassistant.core import HomeAssistant

from .const import DOMAIN


class IrCoordinator:
    """Irrigate Coordinator class."""

    def __init__(self, hass: HomeAssistant) -> None:
        # Passed parameters
        self._hass = hass

        # # Config parameters
        # self._refresh_interval: timedelta = None
        # self._sync_switches: bool = True
        # self._rename_entities = False
        # self._extended_config = False
        # self._restore_from_entity: bool = True
        # self._show_config = False
        # self._global_zone_ids = False
        # self._global_sequence_ids = False

        # Private variables
        # self._controllers: list[IrController] = []
        # self._is_on: bool = False
        # self._sensor_update_required: bool = False
        # self._sensor_last_update: datetime = None
        # self._dirty: bool = True
        # self._component: Entity = None
        # self._initialised: bool = False
        # self._last_tick: datetime = None
        # self._last_muster: datetime = None
        # self._muster_required: bool = False
        # self._remove_shutdown_listener: CALLBACK_TYPE = None
        # self._logger = IULogger(_LOGGER)
        # self._tester = IUTester(self)
        # self._clock = IUClock(self._hass, self, self._async_timer)
        # self._history = IUHistory(self._hass, self.service_history)
        # self._finalised = False
        # self._muster_status: IURQStatus = IURQStatus.NONE

    @property
    def hass(self) -> HomeAssistant:
        """Return the HomeAssistant object."""
        return self._hass

    @property
    def entity_id(self) -> str:
        """Return the HA entity_id for the coordinator. During the registration HA may rename the entity."""
        if self._component is not None:
            return self._component.entity_id
        return f"{DOMAIN}.{COORDINATOR}"

    @property
    def controllers(self) -> "list[IUController]":
        """Return the list of controllers"""
        return self._controllers

    @property
    def clock(self) -> IUClock:
        """Return the clock object"""
        return self._clock

    @property
    def tester(self) -> IUTester:
        """Return the tester object"""
        return self._tester

    @property
    def logger(self) -> IULogger:
        """Return the logger object"""
        return self._logger

    @property
    def history(self) -> IUHistory:
        """Return the history object"""
        return self._history

    @property
    def is_setup(self) -> bool:
        """Indicate if system is setup"""
        return self._is_setup()

    @property
    def component(self) -> Entity:
        """Return the HA integration entity"""
        return self._component

    @property
    def refresh_interval(self) -> timedelta:
        """Returns the refresh_interval property"""
        return self._refresh_interval

    @property
    def initialised(self) -> bool:
        """Return True if we are initialised"""
        return self._initialised

    @property
    def finalised(self) -> bool:
        """Return True if we have been finalised"""
        return self._finalised

    @property
    def configuration(self) -> str:
        """Return the system configuration as JSON"""
        return json.dumps(self.as_dict(self._extended_config), cls=IUJSONEncoder)

    @property
    def show_config(self) -> bool:
        """Return if we should show the system configuration"""
        return self._show_config

    @property
    def restore_from_entity(self) -> bool:
        """Return if the system has should be restored from coordinator data"""
        return self._restore_from_entity

    @property
    def rename_entities(self) -> bool:
        """Indicate if entity renaming is allowed"""
        return self._rename_entities

    @property
    def muster_required(self) -> bool:
        """Return status that muster is pending"""
        return self._muster_required

    def _is_setup(self) -> bool:
        """Wait for sensors to be setup"""
        all_setup: bool = self._hass.is_running and self._component is not None
        for controller in self._controllers:
            all_setup = all_setup and controller.is_setup
        return all_setup

    def initialise(self) -> None:
        """Flag we need to re-initialise. Called by the testing unit when
        starting a new test"""
        self._initialised = False

    def add(self, controller: IUController) -> IUController:
        """Add a new controller to the system"""
        self._controllers.append(controller)
        return controller

    def get(self, index: int) -> IUController:
        """Return the controller by index"""
        if index is not None and 0 <= index < len(self._controllers):
            return self._controllers[index]
        return None

    def find_add(self, coordinator: "IUCoordinator", index: int) -> IUController:
        """Locate and create if required a controller"""
        if index >= len(self._controllers):
            return self.add(IUController(self._hass, coordinator, index))
        return self._controllers[index]

    def clear(self) -> None:
        """Reset the coordinator"""
        # Don't clear controllers
        # self._controllers.clear()
        self._is_on: bool = False

    def load(self, config: OrderedDict) -> "IUCoordinator":
        """Load config data for the system"""
        self.clear()

        global SYSTEM_GRANULARITY  # pylint: disable=global-statement
        SYSTEM_GRANULARITY = config.get(CONF_GRANULARITY, DEFAULT_GRANULARITY)
        self._clock.load(config)

        self._refresh_interval = timedelta(
            seconds=config.get(CONF_REFRESH_INTERVAL, DEFAULT_REFRESH_INTERVAL)
        )
        self._sync_switches = config.get(CONF_SYNC_SWITCHES, True)
        self._rename_entities = config.get(CONF_RENAME_ENTITIES, self._rename_entities)
        self._extended_config = config.get(CONF_EXTENDED_CONFIG, self._extended_config)
        self._restore_from_entity = config.get(
            CONF_RESTORE_FROM_ENTITY, self._restore_from_entity
        )
        self._show_config = config.get(CONF_SHOW_CONFIG, self._show_config)
        cidx: int = 0
        for cidx, controller_config in enumerate(config[CONF_CONTROLLERS]):
            self.find_add(self, cidx).load(controller_config)
        while cidx < len(self._controllers) - 1:
            self._controllers.pop().finalise(True)

        self._tester.load(config.get(CONF_TESTING))
        self._logger.load(config.get(CONF_LOGGING))

        self._dirty = True
        self._muster_required = True
        self.request_update(False)
        self._logger.log_load(config)
        self._history.load(config, self._clock.is_fixed)
        self._global_sequence_ids = config.get(
            CONF_GLOBAL_SEQUENCE_IDS, self._global_sequence_ids
        )
        self._global_zone_ids = config.get(CONF_GLOBAL_ZONE_IDS, self._global_zone_ids)
        self.check_links()

        return self

    def as_dict(self, extended=False) -> OrderedDict:
        """Returns the coordinator as a dict"""
        result = OrderedDict()
        result[CONF_VERSION] = "1.0.1"
        result[CONF_CONTROLLERS] = [ctr.as_dict(extended) for ctr in self._controllers]
        return result

    def muster(self, stime: datetime, force: bool) -> IURQStatus:
        """Calculate run times for system"""
        status = IURQStatus(0)

        self._history.muster(stime, force)

        for controller in self._controllers:
            status |= controller.muster(stime, force)
        self._dirty = False

        return status

    def check_run(self, stime: datetime) -> bool:
        """Update run status. Return True if any entities in
        the tree have changed."""
        status_changed: bool = False

        for controller in self._controllers:
            status_changed |= controller.check_run(stime)

        return status_changed

    def check_links(self) -> bool:
        """Check inter object links"""
        # pylint: disable=too-many-branches
        result = True

        controller_ids = set()
        for controller in self._controllers:
            if controller.controller_id in controller_ids:
                self._logger.log_duplicate_id(controller, None, None, None)
                result = False
            else:
                controller_ids.add(controller.controller_id)
            if not controller.check_links():
                result = False

        schedule_ids = set()
        zone_ids = set()
        sequence_ids = set()
        for controller in self._controllers:
            for zone in controller.zones:
                if self._global_zone_ids:
                    if zone.zone_id in zone_ids:
                        self.logger.log_duplicate_id(controller, zone, None, None)
                        result = False
                    else:
                        zone_ids.add(zone.zone_id)

                for schedule in zone.schedules:
                    if schedule.schedule_id is not None:
                        if schedule.schedule_id in schedule_ids:
                            self._logger.log_duplicate_id(
                                controller, zone, None, schedule
                            )
                            result = False
                        else:
                            schedule_ids.add(schedule.schedule_id)

            for sequence in controller.sequences:
                if self._global_sequence_ids:
                    if sequence.sequence_id in sequence_ids:
                        self.logger.log_duplicate_id(controller, None, sequence, None)
                        result = False
                    else:
                        sequence_ids.add(sequence.sequence_id)

                for schedule in sequence.schedules:
                    if schedule.schedule_id is not None:
                        if schedule.schedule_id in schedule_ids:
                            self._logger.log_duplicate_id(
                                controller, None, sequence, schedule
                            )
                            result = False
                        else:
                            schedule_ids.add(schedule.schedule_id)

        return result

    def request_update(self, deep: bool) -> None:
        """Flag the sensor needs an update. The actual update is done
        in update_sensor"""
        self._sensor_update_required = True
        if deep:
            for controller in self._controllers:
                controller.request_update(True)

    def update_sensor(self, stime: datetime, deep: bool = True) -> None:
        """Update home assistant sensors if required"""
        stime = wash_dt(stime, 1)
        if deep:
            for controller in self._controllers:
                controller.update_sensor(stime)

        if self._component is not None and self._sensor_update_required:
            self._component.schedule_update_ha_state()
            self._sensor_update_required = False
            self._sensor_last_update = stime

    def poll(self, vtime: datetime, force: bool = False) -> None:
        """Poll the system for changes, updates and refreshes.
        vtime is the virtual time if in testing mode, if not then
        it is the actual time"""
        wtime: datetime = wash_dt(vtime)
        if (wtime != self._last_muster) or self._muster_required or force:
            self._muster_required = False
            self._muster_status |= self.muster(wtime, force)
            if not self._muster_status.is_empty() and not self._muster_required:
                self.check_run(wtime)
                self._muster_status = IURQStatus.NONE
            self._last_muster = wtime
        self.update_sensor(vtime)

    def poll_main(self, atime: datetime, force: bool = False) -> None:
        """Post initialisation worker. Divert to testing unit if
        enabled. atime (actual time) is the real world clock"""
        if self._tester.enabled:
            self._tester.poll_test(atime, self.poll)
        else:
            self.poll(atime, force)

    def timer(self, atime: datetime) -> None:
        """System clock entry point"""
        self._last_tick = atime
        if self._initialised:
            self.poll_main(atime)
        else:
            self._initialised = self.is_setup
            if self._initialised:
                self._logger.log_initialised()
                self.check_switches(self._sync_switches, atime)
                self.request_update(True)
                self.poll_main(atime)

    async def _async_timer(self, atime: datetime) -> None:
        """Timer callback"""
        self.timer(atime)

    def finalise(self, turn_off: bool) -> None:
        """Tear down the system and clean up"""
        if not self._finalised:
            for controller in self._controllers:
                controller.finalise(turn_off)
            self._clock.finalise()
            self._history.finalise()
            self._finalised = True

    async def _async_shutdown_listener(self, event: HAEvent) -> None:
        """Home Assistant is shutting down. Attempting to turn off any running
        valves is unlikely to work as the underlying libraries are also in a
        state of shutdown (zwave, zigbee, WiFi). Should this situation change
        then set the following to True."""
        # pylint: disable=unused-argument
        self.finalise(False)

    def listen(self) -> None:
        """Listen for events. This appears to be the earliest signal HA
        sends to tell us we are going down. It would be nice to have some sort
        of heads up while everything is still running. This would enable us to
        tidy up."""
        self._remove_shutdown_listener = self._hass.bus.async_listen_once(
            EVENT_HOMEASSISTANT_STOP, self._async_shutdown_listener
        )

    def _replay_last_timer(self, atime: datetime) -> None:
        """Update after a service call"""
        self.request_update(False)
        self._muster_required = True
        if self._tester.is_testing:
            tick = self._tester.ticker
        elif self._last_tick is not None:
            tick = self._last_tick
        else:
            return
        self.timer(tick)
        self._clock.rearm(atime)

    def remuster(self) -> None:
        """Schedule a muster immediately. This is used during a muster to flag
        another pass is required. This occurs when schedules or other parameters
        are modified within a muster"""
        self._muster_required = True
        self._clock.schedule_immediately = True

    def next_awakening(self) -> datetime:
        """Return the next event time"""
        return IUDTMin(ctr.next_awakening() for ctr in self._controllers).min

    def check_switches(self, resync: bool, stime: datetime) -> list[str]:
        """Check if entities match current status"""
        result: list[str] = []
        for controller in self._controllers:
            result.extend(controller.check_switch(resync, stime))
        return result

    def notify_sequence(
        self,
        event_type: str,
        controller: IUController,
        sequence: IUSequence,
        schedule: IUSchedule,
        sequence_run: IUSequenceRun,
    ) -> None:
        """Send out a notification for start/finish to a sequence"""
        # pylint: disable=too-many-arguments, too-many-positional-arguments

        zone_summary: dict[IUZone, dict] = {}
        for run in sequence_run.runs:
            if not (z := run.zone) in zone_summary:
                zone_summary[z] = {ATTR_DURATION: 0, ATTR_VOLUME: None}
            zone_summary[z][ATTR_DURATION] += run.duration.total_seconds()
        for sqz in sequence_run.volume_stats.values():
            for z, v in sqz.items():
                zone_summary[z][ATTR_VOLUME] = is_none(
                    zone_summary[z][ATTR_VOLUME], 0
                ) + float(v)

        zone_ids = sorted(
            [z.zone_id for z, d in zone_summary.items() if d[ATTR_DURATION] > 0]
        )

        data = {
            ATTR_IU_ID: sequence.unique_id,
            ATTR_ID: controller.controller_id + "_" + sequence.sequence_id,
            ATTR_ENTITY_ID: sequence.entity_id,
            ATTR_VOLUME: sequence.volume,
            ATTR_CONTROLLER: {
                ATTR_INDEX: controller.index,
                ATTR_CONTROLLER_ID: controller.controller_id,
                ATTR_NAME: controller.name,
            },
            ATTR_SEQUENCE: {
                ATTR_INDEX: sequence.index,
                ATTR_SEQUENCE_ID: sequence.sequence_id,
                ATTR_NAME: sequence.name,
            },
            ATTR_ZONES: [
                {
                    ATTR_INDEX: zone.index,
                    ATTR_ZONE_ID: zone.zone_id,
                    ATTR_NAME: zone.name,
                    ATTR_DURATION: round(data[ATTR_DURATION]),
                    ATTR_VOLUME: data[ATTR_VOLUME],
                }
                for zone, data in zone_summary.items()
            ],
            ATTR_RUN: {ATTR_DURATION: round(sequence_run.total_time.total_seconds())},
            ATTR_ZONE_IDS: zone_ids,
        }
        if schedule is not None:
            data[ATTR_SCHEDULE] = {
                ATTR_INDEX: schedule.index,
                ATTR_SCHEDULE_ID: schedule.schedule_id,
                ATTR_NAME: schedule.name,
            }
        else:
            data[ATTR_SCHEDULE] = {
                ATTR_INDEX: None,
                ATTR_SCHEDULE_ID: None,
                ATTR_NAME: RES_MANUAL,
            }
        self._hass.bus.fire(f"{DOMAIN}_{event_type}", data)

    def notify_valve(
        self,
        reason: int,
        stime: datetime,
        state: bool,
        entity_id: str | list[str],
        controller: IUController,
        zone: IUZone,
    ) -> None:
        """Send out notification about valve event. Reason 1=on/off, 2=sync
        3=run change"""
        # pylint: disable=too-many-arguments, too-many-positional-arguments
        # pylint: disable=too-many-locals

        def notify(event_type: str, entity: str, data: dict) -> None:
            data[ATTR_ENTITY_ID] = entity
            self._hass.bus.fire(f"{DOMAIN}_{event_type}", data)

        event_type = EVENT_VALVE_ON if state else EVENT_VALVE_OFF

        duration = TD_ZERO
        volume: float
        flow_rate: float
        iu_id: str
        uid = controller.controller_id
        if zone is None:
            if stime is not None and controller.runs.current_run is not None:
                duration = controller.runs.current_run.end_time - stime
            volume = controller.volume.total
            flow_rate = controller.volume.flow_rate
            iu_id = controller.unique_id
        else:
            if stime is not None and zone.runs.current_run is not None:
                duration = zone.runs.current_run.end_time - stime
            volume = zone.volume.total
            flow_rate = zone.volume.flow_rate
            iu_id = zone.unique_id
            uid += "_" + zone.zone_id
        data = {
            ATTR_IU_ID: iu_id,
            ATTR_ID: uid,
            ATTR_TYPE: reason,
            ATTR_DURATION: round(duration.total_seconds()),
            ATTR_VOLUME: volume,
            ATTR_FLOW_RATE: flow_rate,
            ATTR_CONTROLLER: {
                ATTR_INDEX: controller.index,
                ATTR_CONTROLLER_ID: controller.controller_id,
                ATTR_NAME: controller.name,
            },
        }
        if zone is not None:
            data[ATTR_ZONE] = {
                ATTR_INDEX: zone.index,
                ATTR_ZONE_ID: zone.zone_id,
                ATTR_NAME: zone.name,
            }
        else:
            data[ATTR_ZONE] = {ATTR_INDEX: None, ATTR_ZONE_ID: None, ATTR_NAME: None}

        if isinstance(entity_id, list):
            for ent in entity_id:
                notify(event_type, ent, data)
        else:
            notify(event_type, entity_id, data)

    def notify_switch(
        self,
        event_type: str,
        found: str,
        expected: str,
        entity_id: str,
        controller: IUController,
        zone: IUZone,
    ) -> None:
        """Send out notification about switch resync event"""
        # pylint: disable=too-many-arguments, too-many-positional-arguments
        data = {
            CONF_EXPECTED: expected,
            CONF_FOUND: found,
            CONF_ENTITY_ID: entity_id,
            CONF_CONTROLLER: {CONF_INDEX: controller.index, CONF_NAME: controller.name},
        }
        if zone is not None:
            data[CONF_ZONE] = {CONF_INDEX: zone.index, CONF_NAME: zone.name}
        else:
            data[CONF_ZONE] = {CONF_INDEX: None, CONF_NAME: None}
        self._hass.bus.fire(f"{DOMAIN}_{event_type}", data)

    def register_entity(
        self,
        controller: IUController,
        zone: IUZone,
        sequence: IUSequence,
        entity: Entity,
    ) -> None:
        """A HA entity has been registered"""
        stime = self.service_time()
        if sequence is not None:
            sequence.sequence_sensor = entity
        elif zone is not None:
            zone.zone_sensor = entity
        elif controller is not None:
            controller.master_sensor = entity
        else:
            self._component = entity
        self._logger.log_register_entity(stime, controller, zone, sequence, entity)

    def deregister_entity(
        self,
        controller: IUController,
        zone: IUZone,
        sequence: IUSequence,
        entity: Entity,
    ) -> None:
        """A HA entity has been removed"""
        stime = self.service_time()
        if sequence is not None:
            sequence.finalise()
            sequence.sequence_sensor = None
        elif zone is not None:
            zone.finalise(True)
            zone.zone_sensor = None
        elif controller is not None:
            controller.finalise(True)
            controller.master_sensor = None
        else:
            self.finalise(True)
            self._component = None
        self._logger.log_deregister_entity(stime, controller, zone, sequence, entity)

    def service_time(self) -> datetime:
        """Return a time midway between last and next future tick"""
        if self._tester.is_testing:
            result = self._tester.ticker
            result = self._tester.virtual_time(result)
        elif self._clock.is_fixed and self._last_tick is not None:
            result = self._last_tick + self._clock.track_interval() / 2
        else:
            result = dt.utcnow()
        return wash_dt(result)

    def service_load_schedule(self, data: MappingProxyType) -> None:
        """Handle the load_schedule service call"""
        # pylint: disable=too-many-nested-blocks
        for controller in self._controllers:
            for zone in controller.zones:
                for schedule in zone.schedules:
                    if schedule.schedule_id == data[CONF_SCHEDULE_ID]:
                        schedule.load(data, True)
                        runs: list[IURun] = []
                        for run in zone.runs:
                            if not run.is_sequence and run.schedule == schedule:
                                runs.append(run)
                        for run in runs:
                            zone.runs.remove_run(run)
                        return

            for sequence in controller.sequences:
                for schedule in sequence.schedules:
                    if schedule.schedule_id == data[CONF_SCHEDULE_ID]:
                        schedule.load(data, True)
                        sequence.runs.clear_runs()
                        return

    def service_call(
        self,
        service: str,
        controller: IUController,
        zone: IUZone,
        sequence: IUSequence,
        data: MappingProxyType,
    ) -> ServiceResponse:
        """Entry point for all service calls."""
        # pylint: disable=too-many-branches, too-many-statements
        # pylint: disable=too-many-arguments, too-many-positional-arguments
        changed = True
        stime = self.service_time()

        data1 = dict(data)

        if service in [SERVICE_ENABLE, SERVICE_DISABLE, SERVICE_TOGGLE]:
            if sequence is not None:
                changed = sequence.service_edt(data1, stime, service)
            elif zone is not None:
                if changed := zone.service_edt(data1, stime, service):
                    controller.clear_zone_runs(zone)
            else:
                changed = controller.service_edt(data1, stime, service)
        elif service == SERVICE_SUSPEND:
            render_positive_time_period(data1, CONF_FOR)
            if sequence is not None:
                changed = sequence.service_suspend(data1, stime)
            elif zone is not None:
                if changed := zone.service_suspend(data1, stime):
                    controller.clear_zone_runs(zone)
            else:
                changed = controller.service_suspend(data1, stime)
        elif service == SERVICE_CANCEL:
            if sequence is not None:
                changed = sequence.service_cancel(data1, stime)
            elif zone is not None:
                zone.service_cancel(data1, stime)
            else:
                changed = controller.service_cancel(data1, stime)
        elif service == SERVICE_TIME_ADJUST:
            render_positive_time_period(data1, CONF_ACTUAL)
            render_positive_time_period(data1, CONF_INCREASE)
            render_positive_time_period(data1, CONF_DECREASE)
            render_positive_time_period(data1, CONF_MINIMUM)
            render_positive_time_period(data1, CONF_MAXIMUM)
            render_positive_float(data1, CONF_PERCENTAGE)
            if sequence is not None:
                changed = sequence.service_adjust_time(data1, stime)
            elif zone is not None:
                if changed := zone.service_adjust_time(data1, stime):
                    controller.clear_zone_runs(zone)
            else:
                changed = controller.service_adjust_time(data1, stime)
        elif service == SERVICE_MANUAL_RUN:
            render_positive_time_period(data1, CONF_TIME)
            if sequence is not None:
                sequence.service_manual_run(data1, stime)
            elif zone is not None:
                zone.service_manual_run(data1, stime)
            else:
                controller.service_manual_run(data1, stime)
        elif service == SERVICE_SKIP:
            if sequence is not None:
                sequence.service_skip(data1, stime)
        elif service == SERVICE_PAUSE:
            if sequence is not None:
                changed = sequence.service_pause(data1, stime)
            elif zone is not None:
                pass
            else:
                controller.service_pause(data1, stime)
        elif service == SERVICE_RESUME:
            if sequence is not None:
                changed = sequence.service_resume(data1, stime)
            elif zone is not None:
                pass
            else:
                controller.service_resume(data1, stime)
        elif service == SERVICE_LOAD_SCHEDULE:
            render_positive_time_period(data1, CONF_DURATION)
            self.service_load_schedule(data1)
        else:
            return None

        if changed:
            self._last_tick = stime
            self._logger.log_service_call(
                service, stime, controller, zone, sequence, data1
            )
            self._replay_last_timer(stime)
        else:
            self._logger.log_service_call(
                service, stime, controller, zone, sequence, data1, DEBUG
            )
        return None

    def service_history(self, entity_ids: set[str]) -> None:
        """History service call entry point. The history has changed
        and the sensors require an update"""
        stime = self.service_time()
        for controller in self._controllers:
            for zone in controller.zones:
                if zone.entity_id in entity_ids:
                    zone.schedule_update(stime)

    def start_test(self, test_no: int) -> datetime:
        """Main entry to start a test"""
        self._last_tick = None
        self._last_muster = None
        next_time = dt.utcnow()
        if self._tester.start_test(test_no, next_time) is not None:
            self.timer(next_time)
            return next_time
        return None

    def status_changed(
        self, stime: datetime, controller: IUController, zone: IUZone, state: bool
    ) -> None:
        """Collection point for entities that have changed state"""
        if stime is None:
            stime = self.service_time()
        crumbs: str = ""
        if zone is not None:
            zone_id = zone.index + 1
            if state is True:
                crumbs = zone.runs.current_run.crumbs
        else:
            zone_id = 0
        event = IUEvent().load2(stime, controller.index + 1, zone_id, state, crumbs)
        self._tester.entity_state_changed(event)
        self.request_update(False)
